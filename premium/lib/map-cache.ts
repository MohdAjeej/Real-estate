import Redis from "ioredis";

type GlobalWithMapCache = typeof globalThis & { __harbourMapCache?: Redis };
const globalCache = globalThis as GlobalWithMapCache;

function client() {
  if (!process.env.REDIS_URL) return null;
  if (globalCache.__harbourMapCache) return globalCache.__harbourMapCache;
  const redis = new Redis(process.env.REDIS_URL, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 900,
    retryStrategy: () => null,
  });
  // Redis is an optional cache dependency. Its outage must not take map search down.
  redis.on("error", () => undefined);
  globalCache.__harbourMapCache = redis;
  return redis;
}

async function readyRedis(redis: Redis) {
  if (redis.status === "wait") await redis.connect();
  if (redis.status !== "ready") throw new Error("Redis cache is unavailable");
}

export async function mapCacheGet<T>(key: string): Promise<T | null> {
  const redis = client();
  if (!redis) return null;
  try {
    await readyRedis(redis);
    const raw = await redis.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function mapCacheSet<T>(key: string, value: T) {
  const redis = client();
  if (!redis) return;
  try {
    await readyRedis(redis);
    await redis.set(key, JSON.stringify(value), "EX", 20);
  } catch {
    // A short-lived cache is an optimization; PostgreSQL remains authoritative.
  }
}

import { db, site } from "./db";
import { z } from "zod";
export async function generate(
  text: string,
  query: Record<string, string>,
  total: number,
) {
  const factual = Object.keys(query).length
    ? total +
      " matches for " +
      Object.entries(query)
        .map(([k, v]) => k + " " + v)
        .join(", ") +
      "."
    : "Tell me a city, home type or budget to search properties.";
  if (!process.env.OPENAI_API_KEY) return factual;
  try {
    const r = await fetch(
      (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1") +
        "/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.OPENAI_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
          messages: [
            {
              role: "system",
              content:
                "Give one short, general Toronto home search tip in the language used. Never state prices, addresses, availability, claims about people, eligibility, or advice about neighbourhood demographics. For actions direct users to the site forms. Never claim an action was taken.",
            },
            {
              role: "user",
              content: text.replace(/\S+@\S+|[+\d() -]{9,}/g, "[private]"),
            },
          ],
          max_tokens: 140,
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    const tip = z
      .string()
      .max(650)
      .parse((await r.json()).choices[0].message.content);
    if (!/\d|[$]|https?:/i.test(tip)) return factual + " · AI guidance: " + tip;
  } catch {}
  return factual;
}
export async function trigger(
  trigger: string,
  email?: string,
  event = "signup",
  channel?: string,
) {
  const campaigns = await db.campaign.findMany({
    where: {
      site,
      channel,
      active: true,
      trigger,
      ...(trigger === "Scheduled" ? { id: event } : {}),
    },
  });
  for (const c of campaigns) {
    const subs = await db.subscription.findMany({
      where: {
        site,
        channel: c.channel,
        enabled: true,
        ...(email ? { email } : {}),
      },
    });
    const recipients = c.segment === "All" ? subs : [];
    if (c.segment !== "All") {
      const leads = await db.lead.findMany({
        where: { site, kind: c.segment, consent: true },
        select: { email: true },
      });
      const allowed = new Set(leads.map((l) => l.email));
      recipients.push(...subs.filter((s) => allowed.has(s.email)));
    }
    await db.delivery.createMany({
      data: recipients.map((s) => ({
        site,
        campaignId: c.id,
        subscriptionId: s.id,
        event,
        state: "Pending",
        due: new Date(
          Math.max(Date.now(), c.start.getTime()) + c.delay * 60000,
        ),
      })),
      skipDuplicates: true,
    });
  }
}
/**
 * Brokerage JSON feed sync (kept for the existing admin "sync" action). Now runs
 * through the integration engine so it gets logging, retries, duplicate checks
 * and price/status change detection.
 */
export async function syncFeed() {
  const { syncSource, configuration } = await import("./feeds");
  if (!configuration("brokerage-json").ready) throw Error("Feed disconnected");
  const r = await syncSource("brokerage-json", "Manual");
  if (!r.ok) throw Error("Source error");
  return { count: "counts" in r && r.counts ? r.counts.fetched : 0 };
}

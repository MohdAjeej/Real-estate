"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Upload, Trash2, Plus, ExternalLink } from "lucide-react";
import { useNotice } from "./site";
import { money } from "@/lib/data";
import { roomNames, tourKinds } from "@/lib/tours";

/** JSON call supporting every method (the shared request() helper is GET/POST only). */
async function call(method: string, path: string, data?: unknown) {
  const r = await fetch("/api/v1/" + path, { method, headers: data === undefined ? {} : { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(out.error || (out.issues ? out.issues.map((i: any) => i.message).join("; ") : "Request failed"));
  return out;
}
const get = (path: string) => call("GET", path);
const when = (d?: string | null) => (d ? new Date(d).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" }) : "Never");
const tone: Record<string, string> = {
  Connected: "ok", OK: "ok", Success: "ok", Implemented: "ok", Available: "ok", Approved: "ok", Verified: "ok",
  "Ready to sync": "warn", Partial: "warn", Warning: "warn", "Pending Verification": "warn", "Pending Brokerage Approval": "warn", "Pending approval": "warn", "Pending compliance review": "warn", Running: "warn",
  Error: "bad", Failed: "bad", "Action Required": "bad",
};
export const Badge = ({ s }: { s: string }) => <span className={"badge badge-" + (tone[s] || "muted")}>{s}</span>;

async function upload(file: File, prefix: string) {
  const data = await new Promise<string>((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] || "");
    r.onerror = () => fail(r.error);
    r.readAsDataURL(file);
  });
  return call("POST", "media", { name: file.name, type: file.type, data, prefix }) as Promise<{ url: string }>;
}
function UploadField({ label, prefix, accept, onDone }: { label: string; prefix: string; accept: string; onDone: (url: string) => void }) {
  const say = useNotice((s) => s.say);
  const [busy, setBusy] = useState(false);
  return (
    <label className="outline-btn !inline-flex gap-2 items-center cursor-pointer">
      <Upload size={15} /> {busy ? "Uploading…" : label}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          try {
            onDone((await upload(f, prefix)).url);
            say("Uploaded " + f.name);
          } catch (err: any) {
            say(err.message);
          } finally {
            setBusy(false);
            e.target.value = "";
          }
        }}
      />
    </label>
  );
}

export function AdminModule({ name, properties }: { name: string; properties: { id: string; title: string; city: string; demo?: boolean }[] }) {
  if (name === "Data Sources") return <DataSources />;
  if (name === "Virtual Tours") return <Tours properties={properties} />;
  if (name === "Brochures") return <Brochures properties={properties} />;
  if (name === "Mortgage") return <Mortgage />;
  if (name === "Compliance") return <Compliance />;
  if (name === "Health") return <Health />;
  return null;
}

/* ───────── Property Data Integrations ───────── */
function DataSources() {
  const say = useNotice((s) => s.say);
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["feeds"], queryFn: () => get("integrations/property-feeds") });
  const logs = useQuery({ queryKey: ["sync-logs"], queryFn: () => get("integrations/sync-logs?take=40") });
  const [busy, setBusy] = useState("");
  const [csv, setCsv] = useState("");
  const [result, setResult] = useState<any>(null);
  if (isLoading) return <p>Loading data sources…</p>;
  if (error) return <p role="alert">{(error as Error).message}</p>;
  const sync = async (key: string) => {
    setBusy(key);
    try {
      const r = await call("POST", "integrations/property-feeds/sync", { source: key });
      say(key + ": " + (r.status || (r.ok ? "done" : "failed")));
    } catch (e: any) {
      say(e.message);
    } finally {
      setBusy("");
      qc.invalidateQueries({ queryKey: ["feeds"] });
      qc.invalidateQueries({ queryKey: ["sync-logs"] });
    }
  };
  const t = data.totals;
  return (
    <div className="admin">
      <h2 className="!text-3xl">Property Data Integrations</h2>
      <div className="stat-row">
        {[
          ["Listings (non-demo)", t.listings],
          ["Active", t.active],
          ["Active rentals", t.rentals],
          ["Manual / CSV", t.manual],
          ["Failed imports (30 days)", t.failedImports30d],
          ["Demonstration records", t.demonstration],
        ].map(([k, v]) => (
          <div className="stat" key={k}>
            <b>{Number(v).toLocaleString("en-CA")}</b>
            <small>{k}</small>
          </div>
        ))}
      </div>
      <div className="admin-table">
        <table>
          <thead>
            <tr><th>Source</th><th>Status</th><th>Listings</th><th>Last sync</th><th>Last success</th><th>Configuration</th><th /></tr>
          </thead>
          <tbody>
            {data.sources.map((s: any) => (
              <tr key={s.key}>
                <td>
                  <b>{s.name}</b>
                  <small className="block">{s.provider}{s.docsUrl && <> · <a className="underline" href={s.docsUrl} target="_blank" rel="noreferrer">docs</a></>}</small>
                </td>
                <td><Badge s={s.status} />{s.lastError && <small className="block text-red-700">{s.lastError}</small>}</td>
                <td>{s.listings}</td>
                <td>{when(s.lastSyncAt)}</td>
                <td>{when(s.lastSuccessAt)}</td>
                <td>
                  {s.configuration ? (
                    <small>
                      {s.configuration.missing.length ? "Missing: " + s.configuration.missing.join(", ") : "Credentials set"}
                      {s.configuration.approvalFlag && <> · {s.configuration.approvalFlag}={s.configuration.approved ? "yes" : "not set"}</>}
                    </small>
                  ) : (
                    <small>Built in</small>
                  )}
                </td>
                <td>
                  {s.configuration?.ready && (
                    <button type="button" className="outline-btn !py-1 !px-3" disabled={!!busy} onClick={() => sync(s.key)}>
                      <RefreshCw size={14} className={busy === s.key ? "animate-spin" : ""} /> Sync now
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small className="block">Credentials are read from server environment variables and are never shown here. A source syncs only when its credentials and its written-approval flag are both set.</small>

      <h3 className="!text-2xl pt-8">CSV import (manual fallback)</h3>
      <p className="text-sm">Columns: {data.csvColumns.join(", ")}. Each row must include <code>authorized=true</code> confirming the brokerage may advertise it. Up to 500 rows.</p>
      <div className="tools">
        <label className="outline-btn !inline-flex gap-2 items-center cursor-pointer">
          <Upload size={15} /> Choose CSV
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => setCsv((await e.target.files?.[0]?.text()) || "")} />
        </label>
        <button type="button" className="btn" disabled={!csv || busy === "csv"} onClick={async () => {
          setBusy("csv");
          try { setResult(await call("POST", "integrations/property-feeds/import", { csv })); qc.invalidateQueries({ queryKey: ["feeds"] }); qc.invalidateQueries({ queryKey: ["sync-logs"] }); }
          catch (e: any) { say(e.message); } finally { setBusy(""); }
        }}>Import {csv ? "(" + (csv.trim().split(/\r?\n/).length - 1) + " rows)" : ""}</button>
      </div>
      {result && <pre className="admin-pre">{JSON.stringify(result, null, 2)}</pre>}

      <h3 className="!text-2xl pt-8">Recent updates</h3>
      <div className="admin-table">
        <table>
          <thead><tr><th>Listing</th><th>Source</th><th>Price</th><th>Status</th><th>Updated</th></tr></thead>
          <tbody>
            {data.recent.map((r: any) => (
              <tr key={r.id}><td>{r.title}, {r.city}</td><td>{r.sourceKey || "manual"}</td><td>{money(r.price)}</td><td>{r.status}</td><td>{when(r.updated)}</td></tr>
            ))}
            {!data.recent.length && <tr><td colSpan={5}>No non-demonstration listings yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <h3 className="!text-2xl pt-8">Sync log</h3>
      <div className="admin-table">
        <table>
          <thead><tr><th>When</th><th>Source</th><th>Trigger</th><th>Status</th><th>Fetched</th><th>New</th><th>Changed</th><th>Price Δ</th><th>Removed</th><th>Dupes</th><th>Failed</th><th>Message</th></tr></thead>
          <tbody>
            {(logs.data?.rows || []).map((l: any) => (
              <tr key={l.id}>
                <td>{when(l.created)}</td><td>{l.source.name}</td><td>{l.trigger}</td><td><Badge s={l.status} /></td>
                <td>{l.fetched}</td><td>{l.inserted}</td><td>{l.changed}</td><td>{l.priceChanges}</td><td>{l.removed}</td><td>{l.duplicates}</td><td>{l.failed}</td>
                <td><small>{l.message}{Array.isArray(l.errors) && l.errors.length ? " · " + l.errors.slice(0, 3).map((e: any) => (typeof e === "string" ? e : e.error || JSON.stringify(e))).join("; ") : ""}</small></td>
              </tr>
            ))}
            {!logs.data?.rows?.length && <tr><td colSpan={12}>No sync runs yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <h3 className="!text-2xl pt-8">Map settings</h3>
      <p className="text-sm">
        Map search uses only listings with authorized coordinates (never demonstration records). Choose how each listing&apos;s location may be shown: Exact, Approximate (rounded to about 1 km, address withheld) or Hidden (not on maps; &ldquo;location on request&rdquo;).
        Browser key: <b>{process.env.NEXT_PUBLIC_MAPS_KEY ? "configured" : "not configured"}</b>; map ID: <b>{process.env.NEXT_PUBLIC_MAPS_MAP_ID ? "configured" : "not configured (boundary shading disabled)"}</b>.
      </p>
      <div className="admin-table">
        <table>
          <thead><tr><th>Listing</th><th>Coordinates</th><th>Location display</th></tr></thead>
          <tbody>
            {data.locations.map((l: any) => (
              <tr key={l.id}>
                <td>{l.title}, {l.city}</td>
                <td>{l.mapped ? "Yes" : <small>None (not on maps)</small>}</td>
                <td>
                  <select
                    aria-label={"Location display for " + l.title}
                    defaultValue={l.display}
                    onChange={async (e) => {
                      try { await call("PATCH", "properties/" + l.id + "/location", { display: e.target.value }); say("Location display saved"); }
                      catch (err: any) { say(err.message); e.target.value = l.display; }
                    }}
                  >
                    {["Exact", "Approximate", "Hidden"].map((d) => <option key={d}>{d}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {!data.locations.length && <tr><td colSpan={3}>No non-demonstration listings yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ───────── Virtual Tours ───────── */
const emptyTour = { id: "", propertyId: "", title: "", description: "", kind: "YouTube", url: "", thumbnail: "", published: false, authorized: false, order: 0, rooms: [] as any[], panoramas: [] as any[], floorPlans: [] as any[] };
function Tours({ properties }: { properties: { id: string; title: string; city: string; demo?: boolean }[] }) {
  const say = useNotice((s) => s.say);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["tours"], queryFn: () => get("virtual-tours") });
  const [edit, setEdit] = useState<typeof emptyTour | null>(null);
  const real = properties.filter((p) => !p.demo);
  const title = (id: string) => properties.find((p) => p.id === id)?.title || "Unknown listing";
  async function save() {
    if (!edit) return;
    const { id, ...body } = edit;
    const payload = {
      ...body,
      thumbnail: body.thumbnail || null,
      rooms: body.rooms.map((r: any) => ({ name: r.name, description: r.description || "", startSeconds: r.startSeconds === "" || r.startSeconds == null ? null : Number(r.startSeconds), mediaUrl: r.mediaUrl || null, floorPlan: r.floorPlan === "" || r.floorPlan == null ? null : Number(r.floorPlan), planX: r.planX === "" || r.planX == null ? null : Number(r.planX), planY: r.planY === "" || r.planY == null ? null : Number(r.planY) })),
      panoramas: body.panoramas.map((p: any) => ({ url: p.url, title: p.title || "", room: p.room || null, initialYaw: Number(p.initialYaw) || 0 })),
      floorPlans: body.floorPlans.map((f: any) => ({ level: f.level, title: f.title || "", imageUrl: f.imageUrl, areaSqft: f.areaSqft ? Number(f.areaSqft) : null })),
    };
    try {
      await call(id ? "PATCH" : "POST", id ? "virtual-tours/" + id : "virtual-tours", payload);
      say("Tour saved");
      setEdit(null);
      qc.invalidateQueries({ queryKey: ["tours"] });
    } catch (e: any) {
      say(e.message);
    }
  }
  const open = (t: any) =>
    setEdit({
      ...emptyTour,
      ...t,
      thumbnail: t.thumbnail || "",
      rooms: t.rooms.map((r: any) => ({ ...r, floorPlan: t.floorPlans.findIndex((f: any) => f.id === r.floorPlanId) >= 0 ? t.floorPlans.findIndex((f: any) => f.id === r.floorPlanId) : "" })),
      panoramas: t.panoramas.map((p: any) => ({ ...p, room: t.rooms.find((r: any) => r.id === p.roomId)?.name || "" })),
    });
  const list = (k: "rooms" | "panoramas" | "floorPlans", i: number, patch: any) => setEdit((e) => e && { ...e, [k]: e[k].map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)) });
  const drop = (k: "rooms" | "panoramas" | "floorPlans", i: number) => setEdit((e) => e && { ...e, [k]: e[k].filter((_: any, j: number) => j !== i) });

  if (edit)
    return (
      <div className="admin">
        <h2 className="!text-3xl">{edit.id ? "Edit tour" : "New virtual tour"}</h2>
        <div className="fields">
          <label>Listing
            <select value={edit.propertyId} onChange={(e) => setEdit({ ...edit, propertyId: e.target.value })}>
              <option value="">Choose a listing</option>
              {real.map((p) => <option key={p.id} value={p.id}>{p.title} · {p.city}</option>)}
            </select>
          </label>
          <label>Title<input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></label>
          <label>Format
            <select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })}>{tourKinds.map((k) => <option key={k}>{k}</option>)}</select>
          </label>
          <label>Video / tour URL<input value={edit.url} placeholder="https://youtube.com/shorts/… or my.matterport.com/show/?m=…" onChange={(e) => setEdit({ ...edit, url: e.target.value })} /></label>
          <label>Thumbnail URL<input value={edit.thumbnail} onChange={(e) => setEdit({ ...edit, thumbnail: e.target.value })} /></label>
          <label>Order<input type="number" min={0} value={edit.order} onChange={(e) => setEdit({ ...edit, order: Number(e.target.value) })} /></label>
        </div>
        <label className="block">Description<textarea rows={3} className="w-full border p-2" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
        <div className="tools">
          <UploadField label="Upload MP4" prefix="tour" accept="video/mp4" onDone={(url) => setEdit({ ...edit, url, kind: ["MP4", "Drone", "Cinematic"].includes(edit.kind) ? edit.kind : "MP4" })} />
          <UploadField label="Upload thumbnail" prefix="thumb" accept="image/jpeg,image/png,image/webp" onDone={(thumbnail) => setEdit({ ...edit, thumbnail })} />
        </div>

        <h3 className="!text-xl pt-6">Floor plans</h3>
        {edit.floorPlans.map((f: any, i: number) => (
          <div className="admin-row" key={i}>
            <input placeholder="Level (e.g. Main floor)" value={f.level} onChange={(e) => list("floorPlans", i, { level: e.target.value })} />
            <input placeholder="Image URL" value={f.imageUrl} onChange={(e) => list("floorPlans", i, { imageUrl: e.target.value })} />
            <input placeholder="ft²" type="number" value={f.areaSqft || ""} onChange={(e) => list("floorPlans", i, { areaSqft: e.target.value })} />
            <UploadField label="Image" prefix="plan" accept="image/jpeg,image/png,image/webp" onDone={(imageUrl) => list("floorPlans", i, { imageUrl })} />
            <button type="button" aria-label="Remove floor plan" onClick={() => drop("floorPlans", i)}><Trash2 size={15} /></button>
          </div>
        ))}
        <button type="button" className="outline-btn" onClick={() => setEdit({ ...edit, floorPlans: [...edit.floorPlans, { level: "", imageUrl: "", areaSqft: "" }] })}><Plus size={15} /> Floor plan</button>

        <h3 className="!text-xl pt-6">Rooms</h3>
        <small className="block">Only add rooms that appear in the media: a start time in the video, a room photo/clip, or a 360° photo. Rooms with nothing to show are hidden from visitors.</small>
        {edit.rooms.map((r: any, i: number) => (
          <div className="admin-row" key={i}>
            <select value={r.name} onChange={(e) => list("rooms", i, { name: e.target.value })}>{roomNames.map((n) => <option key={n}>{n}</option>)}</select>
            <input placeholder="Start (seconds)" type="number" min={0} value={r.startSeconds ?? ""} onChange={(e) => list("rooms", i, { startSeconds: e.target.value })} />
            <input placeholder="Room media URL" value={r.mediaUrl || ""} onChange={(e) => list("rooms", i, { mediaUrl: e.target.value })} />
            <select value={r.floorPlan ?? ""} onChange={(e) => list("rooms", i, { floorPlan: e.target.value })}>
              <option value="">No plan</option>
              {edit.floorPlans.map((f: any, j: number) => <option key={j} value={j}>{f.level || "Plan " + (j + 1)}</option>)}
            </select>
            <input placeholder="Plan X 0–1" type="number" step="0.01" min={0} max={1} value={r.planX ?? ""} onChange={(e) => list("rooms", i, { planX: e.target.value })} />
            <input placeholder="Plan Y 0–1" type="number" step="0.01" min={0} max={1} value={r.planY ?? ""} onChange={(e) => list("rooms", i, { planY: e.target.value })} />
            <button type="button" aria-label="Remove room" onClick={() => drop("rooms", i)}><Trash2 size={15} /></button>
          </div>
        ))}
        <button type="button" className="outline-btn" onClick={() => setEdit({ ...edit, rooms: [...edit.rooms, { name: roomNames[0], startSeconds: "", mediaUrl: "" }] })}><Plus size={15} /> Room</button>

        <h3 className="!text-xl pt-6">360° photos</h3>
        {edit.panoramas.map((p: any, i: number) => (
          <div className="admin-row" key={i}>
            <input placeholder="Equirectangular image URL" value={p.url} onChange={(e) => list("panoramas", i, { url: e.target.value })} />
            <input placeholder="Title" value={p.title} onChange={(e) => list("panoramas", i, { title: e.target.value })} />
            <select value={p.room || ""} onChange={(e) => list("panoramas", i, { room: e.target.value })}>
              <option value="">No room</option>
              {roomNames.map((n) => <option key={n}>{n}</option>)}
            </select>
            <UploadField label="Image" prefix="pano" accept="image/jpeg,image/png,image/webp" onDone={(url) => list("panoramas", i, { url })} />
            <button type="button" aria-label="Remove panorama" onClick={() => drop("panoramas", i)}><Trash2 size={15} /></button>
          </div>
        ))}
        <button type="button" className="outline-btn" onClick={() => setEdit({ ...edit, panoramas: [...edit.panoramas, { url: "", title: "", room: "", initialYaw: 0 }] })}><Plus size={15} /> 360° photo</button>

        <div className="panel mt-6">
          <label className="flex gap-3 items-start">
            <input type="checkbox" checked={edit.authorized} onChange={(e) => setEdit({ ...edit, authorized: e.target.checked, published: e.target.checked && edit.published })} />
            <span>I confirm this media shows this property as it is, any staging or rendering is labelled, and the brokerage holds the rights and the seller&apos;s consent to publish it.</span>
          </label>
          <label className="flex gap-3 items-center mt-2">
            <input type="checkbox" disabled={!edit.authorized} checked={edit.published} onChange={(e) => setEdit({ ...edit, published: e.target.checked })} /> Published
          </label>
        </div>
        <div className="tools">
          <button type="button" className="btn" onClick={save}>Save tour</button>
          <button type="button" className="outline-btn" onClick={() => setEdit(null)}>Cancel</button>
        </div>
      </div>
    );

  return (
    <div className="admin">
      <div className="between">
        <h2 className="!text-3xl">Virtual Tours</h2>
        <button type="button" className="btn" disabled={!real.length} onClick={() => setEdit({ ...emptyTour })}><Plus size={15} /> New tour</button>
      </div>
      {!real.length && <p>Tours can be attached only to real (non-demonstration) listings. Add a listing first.</p>}
      {isLoading ? <p>Loading…</p> : (
        <div className="admin-table">
          <table>
            <thead><tr><th>Tour</th><th>Listing</th><th>Format</th><th>Rooms</th><th>360°</th><th>Plans</th><th>Status</th><th /></tr></thead>
            <tbody>
              {(data?.tours || []).map((t: any) => (
                <tr key={t.id}>
                  <td><b>{t.title}</b></td>
                  <td>{title(t.propertyId)}</td>
                  <td>{t.kind}</td>
                  <td>{t.rooms.length}</td><td>{t.panoramas.length}</td><td>{t.floorPlans.length}</td>
                  <td><Badge s={t.published ? "Connected" : t.authorized ? "Ready to sync" : "Action Required"} /> <small>{t.published ? "Published" : t.authorized ? "Unpublished" : "Not authorized"}</small></td>
                  <td className="whitespace-nowrap">
                    <button type="button" className="underline" onClick={() => open(t)}>Edit</button>{" · "}
                    <button type="button" className="underline" onClick={async () => { try { await call("PATCH", "virtual-tours/" + t.id, { published: !t.published }); qc.invalidateQueries({ queryKey: ["tours"] }); } catch (e: any) { say(e.message); } }}>{t.published ? "Unpublish" : "Publish"}</button>{" · "}
                    <button type="button" className="underline text-red-700" onClick={async () => { try { await call("DELETE", "virtual-tours/" + t.id); qc.invalidateQueries({ queryKey: ["tours"] }); say("Tour deleted"); } catch (e: any) { say(e.message); } }}>Delete</button>
                  </td>
                </tr>
              ))}
              {!data?.tours?.length && <tr><td colSpan={8}>No tours yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ───────── Brochures ───────── */
function Brochures({ properties }: { properties: { id: string; title: string; city: string; demo?: boolean }[] }) {
  const say = useNotice((s) => s.say);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["brochures-admin"], queryFn: () => get("brochures?all=1") });
  const [form, setForm] = useState<any>(null);
  const [pick, setPick] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["brochures-admin"] });
  const patch = async (id: string, body: any) => {
    try { await call("PATCH", "brochures/" + id, body); refresh(); } catch (e: any) { say(e.message); }
  };
  if (isLoading) return <p>Loading…</p>;
  const count = (id: string, variant: string) => data.byVariant.find((v: any) => v.brochureId === id && v.variant === variant)?._count || 0;
  return (
    <div className="admin">
      <h2 className="!text-3xl">Brochures</h2>
      <p className="text-sm">Brochure enquiries (leads tagged “brochure”): <b>{data.enquiries}</b></p>
      {data.rows.map((b: any) => (
        <div className="panel mb-4" key={b.id}>
          <div className="between">
            <div><b>{b.title}</b> <small>· {b.kind} · {b.published ? "published" : "unpublished"}</small></div>
            <div className="tools">
              <small>Views {count(b.id, "view")} · PDF {count(b.id, "web")} · Print {count(b.id, "print")} · Shares {count(b.id, "share")}</small>
              <button type="button" className="outline-btn !py-1 !px-3" onClick={() => patch(b.id, { published: !b.published })}>{b.published ? "Unpublish" : "Publish"}</button>
              <button type="button" className="outline-btn !py-1 !px-3" onClick={() => setForm({ brochureId: b.id, title: b.title, description: b.description, kind: b.kind, pages: b.versions[0]?.pages || 24, webUrl: "", printUrl: "", coverUrl: b.coverUrl || "", label: "", notes: "", publish: false })}>Upload new version</button>
            </div>
          </div>
          <div className="admin-table">
            <table>
              <thead><tr><th>Version</th><th>Label</th><th>Pages</th><th>Files</th><th>Status</th><th>Live</th><th /></tr></thead>
              <tbody>
                {b.versions.map((v: any) => (
                  <tr key={v.id}>
                    <td>v{v.version}</td><td>{v.label}<small className="block">{v.notes}</small></td><td>{v.pages}</td>
                    <td className="whitespace-nowrap">
                      <a className="underline" href={v.webUrl} target="_blank" rel="noreferrer">Web</a>
                      {v.printUrl && <> · <a className="underline" href={v.printUrl} target="_blank" rel="noreferrer">Print</a></>}
                      {v.sourceUrl && <> · <a className="underline" href={v.sourceUrl} target="_blank" rel="noreferrer">Source</a></>}
                    </td>
                    <td><Badge s={v.status} /></td>
                    <td>{v.published ? "Yes" : "No"}</td>
                    <td className="whitespace-nowrap">
                      <button type="button" className="underline" onClick={() => patch(b.id, { versionId: v.id, versionPublished: !v.published })}>{v.published ? "Unpublish" : "Make live"}</button>{" · "}
                      <button type="button" className="underline" onClick={() => patch(b.id, { versionId: v.id, status: "Approved" })}>Record approval</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <div className="tools">
        <button type="button" className="btn" onClick={() => setForm({ title: "", description: "", kind: "Company", pages: 24, webUrl: "", printUrl: "", coverUrl: "", label: "", notes: "", publish: false })}><Plus size={15} /> New brochure</button>
        <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Listing for a property brochure">
          <option value="">Property brochure for…</option>
          {properties.map((p) => <option key={p.id} value={p.id}>{p.title} · {p.city}{p.demo ? " (demo)" : ""}</option>)}
        </select>
        {pick && (
          <a className="outline-btn !inline-flex gap-2 items-center" target="_blank" rel="noreferrer" href={"/properties/" + (properties.find((p) => p.id === pick) as any)?.slug + "/brochure"}>
            Generate <ExternalLink size={14} />
          </a>
        )}
      </div>
      <small className="block">Property brochures are generated from the listing&apos;s own data and print to A4 PDF from the browser.</small>

      {form && (
        <div className="panel mt-6">
          <h3 className="!text-xl">{form.brochureId ? "New version" : "New brochure"}</h3>
          <div className="fields">
            <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label>Version label<input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></label>
            <label>Pages<input type="number" min={1} value={form.pages} onChange={(e) => setForm({ ...form, pages: Number(e.target.value) })} /></label>
            {!form.brochureId && (
              <label>Type<select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option>Company</option><option>Property</option></select></label>
            )}
          </div>
          <label className="block">Description<textarea rows={2} className="w-full border p-2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div className="tools">
            <UploadField label={form.webUrl ? "Web PDF ✓" : "Web PDF"} prefix="brochure" accept="application/pdf" onDone={(webUrl) => setForm((f: any) => ({ ...f, webUrl }))} />
            <UploadField label={form.printUrl ? "Print PDF ✓" : "Print PDF"} prefix="brochure" accept="application/pdf" onDone={(printUrl) => setForm((f: any) => ({ ...f, printUrl }))} />
            <UploadField label={form.coverUrl ? "Cover ✓" : "Cover image"} prefix="cover" accept="image/jpeg,image/png,image/webp" onDone={(coverUrl) => setForm((f: any) => ({ ...f, coverUrl }))} />
          </div>
          <label className="block">Notes<input className="w-full border p-2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
          <label className="flex gap-2 items-center"><input type="checkbox" checked={form.publish} onChange={(e) => setForm({ ...form, publish: e.target.checked })} /> Make this version live (replaces the current one)</label>
          <div className="tools">
            <button type="button" className="btn" disabled={!form.webUrl || !form.title} onClick={async () => {
              try {
                await call("POST", "brochures", { ...form, printUrl: form.printUrl || null, coverUrl: form.coverUrl || null });
                setForm(null); refresh(); say("Brochure saved");
              } catch (e: any) { say(e.message); }
            }}>Save</button>
            <button type="button" className="outline-btn" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── Mortgage rates, calculator settings, reports ───────── */
function Mortgage() {
  const say = useNotice((s) => s.say);
  const qc = useQueryClient();
  const rates = useQuery({ queryKey: ["rates"], queryFn: () => get("mortgage/rates") });
  const params = useQuery({ queryKey: ["params-all"], queryFn: () => get("mortgage/parameters?all=1") });
  const reports = useQuery({ queryKey: ["calc-reports"], queryFn: () => get("mortgage/reports?days=30") });
  const [manual, setManual] = useState({ label: "", termYears: 5, rate: "", observedOn: new Date().toISOString().slice(0, 10), sourceUrl: "" });
  const [busy, setBusy] = useState(false);
  return (
    <div className="admin">
      <div className="between">
        <h2 className="!text-3xl">Mortgage Rates</h2>
        <button type="button" className="btn" disabled={busy} onClick={async () => {
          setBusy(true);
          try { const r = await call("POST", "mortgage/rates/sync", {}); say(r.results.filter((x: any) => x.ok).length + " series updated"); qc.invalidateQueries({ queryKey: ["rates"] }); }
          catch (e: any) { say(e.message); } finally { setBusy(false); }
        }}><RefreshCw size={15} className={busy ? "animate-spin" : ""} /> Sync Bank of Canada</button>
      </div>
      {rates.data?.error && <p role="alert" className="text-red-700">Last sync error: {rates.data.error}</p>}
      <div className="admin-table">
        <table>
          <thead><tr><th>Series</th><th>Rate</th><th>Observation</th><th>Fetched</th><th>Mode</th><th>Source</th></tr></thead>
          <tbody>
            {(rates.data?.rates || []).map((r: any) => (
              <tr key={r.key}><td>{r.label}<small className="block">{r.seriesId}</small></td><td>{r.rate.toFixed(2)}%</td><td>{r.observedOn}</td><td>{when(r.fetchedAt)}</td><td>{r.manual ? "Manual" : "Automatic"}</td><td><a className="underline" href={r.sourceUrl} target="_blank" rel="noreferrer">{r.source}</a></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="panel">
        <summary>Add a manual reference rate (e.g. a lender&apos;s published rate)</summary>
        <div className="fields">
          <label>Label<input value={manual.label} placeholder="Lender X 5-year fixed" onChange={(e) => setManual({ ...manual, label: e.target.value })} /></label>
          <label>Term (years)<input type="number" value={manual.termYears} onChange={(e) => setManual({ ...manual, termYears: Number(e.target.value) })} /></label>
          <label>Rate %<input type="number" step="0.01" value={manual.rate} onChange={(e) => setManual({ ...manual, rate: e.target.value })} /></label>
          <label>Published on<input type="date" value={manual.observedOn} onChange={(e) => setManual({ ...manual, observedOn: e.target.value })} /></label>
          <label>Source URL<input value={manual.sourceUrl} onChange={(e) => setManual({ ...manual, sourceUrl: e.target.value })} /></label>
        </div>
        <button type="button" className="btn" onClick={async () => {
          try { await call("POST", "mortgage/rates", { ...manual, rate: Number(manual.rate) }); qc.invalidateQueries({ queryKey: ["rates"] }); say("Rate saved"); }
          catch (e: any) { say(e.message); }
        }}>Save manual rate</button>
      </details>

      <h3 className="!text-2xl pt-8">Calculator settings (date-versioned)</h3>
      <div className="admin-table">
        <table>
          <thead><tr><th>Parameter</th><th>Effective from</th><th>Status</th><th>Source</th><th>Notes</th><th /></tr></thead>
          <tbody>
            {(params.data?.rows || []).map((p: any) => (
              <tr key={p.id}>
                <td>{p.key}</td><td>{p.effectiveFrom.slice(0, 10)}</td><td><Badge s={p.status} /></td>
                <td><a className="underline" href={p.sourceUrl} target="_blank" rel="noreferrer">{p.source}</a></td>
                <td><small>{p.notes}</small></td>
                <td className="whitespace-nowrap">
                  {p.status !== "Verified" && (
                    <button type="button" className="underline" onClick={async () => {
                      try { await call("POST", "mortgage/parameters", { id: p.id, key: p.key, effectiveFrom: p.effectiveFrom, source: p.source, sourceUrl: p.sourceUrl, status: "Verified", notes: "Verified against " + p.sourceUrl + " on " + new Date().toISOString().slice(0, 10) }); qc.invalidateQueries({ queryKey: ["params-all"] }); }
                      catch (e: any) { say(e.message); }
                    }}>Mark verified</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="panel">
        <summary>View or add a version (JSON)</summary>
        <ParameterEditor rows={params.data?.rows || []} onSaved={() => qc.invalidateQueries({ queryKey: ["params-all"] })} />
      </details>

      <h3 className="!text-2xl pt-8">Calculation reports (last 30 days)</h3>
      {reports.data && (
        <>
          <div className="stat-row">
            {[
              ["Calculations", reports.data.total.toLocaleString("en-CA")],
              ["Average price", reports.data.averagePrice ? money(reports.data.averagePrice) : "—"],
              ["Average rate", reports.data.averageRate ? reports.data.averageRate + "%" : "—"],
            ].map(([k, v]) => <div className="stat" key={k}><b>{v}</b><small>{k}</small></div>)}
          </div>
          <div className="admin-table">
            <table>
              <thead><tr><th>Type</th><th>Count</th></tr></thead>
              <tbody>
                {reports.data.byKind.map((k: any) => <tr key={k.kind}><td>{k.kind}</td><td>{k.count}</td></tr>)}
                {reports.data.byFrequency.map((k: any) => <tr key={"f" + k.frequency}><td>Payment · {k.frequency}</td><td>{k.count}</td></tr>)}
                {reports.data.bySource.map((k: any) => <tr key={"s" + k.source}><td>Rate source · {k.source}</td><td>{k.count}</td></tr>)}
              </tbody>
            </table>
          </div>
          <small>Calculations are stored anonymously (no names, emails or IP addresses) to understand how the tools are used.</small>
        </>
      )}
    </div>
  );
}
function ParameterEditor({ rows, onSaved }: { rows: any[]; onSaved: () => void }) {
  const say = useNotice((s) => s.say);
  const [key, setKey] = useState("cmhc-insurance");
  const latest = rows.find((r) => r.key === key);
  const [text, setText] = useState("");
  const [meta, setMeta] = useState({ effectiveFrom: "", source: "", sourceUrl: "", notes: "" });
  return (
    <div>
      <div className="fields">
        <label>Parameter<select value={key} onChange={(e) => { setKey(e.target.value); setText(""); }}><option>cmhc-insurance</option><option>land-transfer-tax</option></select></label>
        <label>Effective from<input type="date" value={meta.effectiveFrom} onChange={(e) => setMeta({ ...meta, effectiveFrom: e.target.value })} /></label>
        <label>Source<input value={meta.source} onChange={(e) => setMeta({ ...meta, source: e.target.value })} /></label>
        <label>Source URL<input value={meta.sourceUrl} onChange={(e) => setMeta({ ...meta, sourceUrl: e.target.value })} /></label>
      </div>
      <textarea rows={14} className="w-full border p-2 font-mono text-xs" value={text || (latest ? JSON.stringify(latest.data, null, 2) : "")} onChange={(e) => setText(e.target.value)} />
      <small className="block">Tiers are [upper limit, rate]; use null for the open top tier. Insurance rates are percentages; transfer-tax rates are decimals.</small>
      <button type="button" className="btn" onClick={async () => {
        try {
          const data = JSON.parse(text || JSON.stringify(latest?.data));
          await call("POST", "mortgage/parameters", { key, ...meta, data, status: "Pending Verification" });
          say("Version added"); onSaved();
        } catch (e: any) { say(e.message); }
      }}>Add version</button>
    </div>
  );
}

/* ───────── RECO compliance ───────── */
function Compliance() {
  const say = useNotice((s) => s.say);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["compliance"], queryFn: () => get("compliance/checklist") });
  const [open, setOpen] = useState<any>(null);
  if (isLoading) return <p>Loading…</p>;
  return (
    <div className="admin">
      <h2 className="!text-3xl">RECO Compliance Checklist</h2>
      <p className="text-sm">{data.notice}</p>
      <div className="stat-row">
        {Object.entries(data.summary).map(([k, v]) => <div className="stat" key={k}><b>{String(v)}</b><small>{k}</small></div>)}
      </div>
      <div className="admin-table">
        <table>
          <thead><tr><th>#</th><th>Requirement</th><th>Official reference</th><th>Status</th><th>Supporting evidence</th><th>Pending information</th><th>Required approval</th><th>Reviewer</th><th>Review date</th><th /></tr></thead>
          <tbody>
            {data.rows.map((r: any) => (
              <tr key={r.id}>
                <td>{r.code}</td>
                <td><b>{r.requirement}</b><small className="block">{r.category}</small></td>
                <td><a className="underline" href={r.referenceUrl} target="_blank" rel="noreferrer">{r.reference}</a></td>
                <td><Badge s={r.status} /></td>
                <td><small>{r.evidence}</small></td>
                <td><small>{r.pending}</small></td>
                <td>{r.approval}</td>
                <td>{r.reviewer || "—"}</td>
                <td>{r.reviewedAt ? r.reviewedAt.slice(0, 10) : "—"}</td>
                <td><button type="button" className="underline" onClick={() => setOpen({ id: r.id, code: r.code, status: r.status, evidence: r.evidence, pending: r.pending, notes: "" })}>Review</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <div className="panel mt-4">
          <h3 className="!text-xl">Review {open.code}</h3>
          <div className="fields">
            <label>Status<select value={open.status} onChange={(e) => setOpen({ ...open, status: e.target.value })}>{data.statuses.map((s: string) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <label className="block">Supporting evidence<textarea rows={3} className="w-full border p-2" value={open.evidence} onChange={(e) => setOpen({ ...open, evidence: e.target.value })} /></label>
          <label className="block">Pending information<textarea rows={2} className="w-full border p-2" value={open.pending} onChange={(e) => setOpen({ ...open, pending: e.target.value })} /></label>
          <label className="block">Review notes<textarea rows={2} className="w-full border p-2" value={open.notes} onChange={(e) => setOpen({ ...open, notes: e.target.value })} /></label>
          <div className="tools">
            <button type="button" className="btn" onClick={async () => {
              try { await call("PATCH", "compliance/checklist/" + open.id, open); setOpen(null); qc.invalidateQueries({ queryKey: ["compliance"] }); say("Review recorded"); }
              catch (e: any) { say(e.message); }
            }}>Record review</button>
            <button type="button" className="outline-btn" onClick={() => setOpen(null)}>Cancel</button>
          </div>
        </div>
      )}
      <Consents />
    </div>
  );
}
function Consents() {
  const say = useNotice((s) => s.say);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["consents"], queryFn: () => get("compliance/consents") });
  const [f, setF] = useState({ kind: "Property advertising", grantedBy: "", documentRef: "", grantedAt: new Date().toISOString().slice(0, 10), notes: "" });
  return (
    <>
      <h3 className="!text-2xl pt-8">Marketing consents</h3>
      <div className="admin-table">
        <table>
          <thead><tr><th>Type</th><th>Granted by</th><th>Document</th><th>Date</th><th>Notes</th></tr></thead>
          <tbody>
            {(data?.rows || []).map((c: any) => <tr key={c.id}><td>{c.kind}</td><td>{c.grantedBy}</td><td>{c.documentRef}</td><td>{c.grantedAt.slice(0, 10)}</td><td><small>{c.notes}</small></td></tr>)}
            {!data?.rows?.length && <tr><td colSpan={5}>No consents recorded.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="fields">
        <label>Type<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{(data?.kinds || []).map((k: string) => <option key={k}>{k}</option>)}</select></label>
        <label>Granted by<input value={f.grantedBy} onChange={(e) => setF({ ...f, grantedBy: e.target.value })} /></label>
        <label>Signed document reference<input value={f.documentRef} onChange={(e) => setF({ ...f, documentRef: e.target.value })} /></label>
        <label>Date<input type="date" value={f.grantedAt} onChange={(e) => setF({ ...f, grantedAt: e.target.value })} /></label>
      </div>
      <button type="button" className="outline-btn" onClick={async () => {
        try { await call("POST", "compliance/consents", f); qc.invalidateQueries({ queryKey: ["consents"] }); say("Consent recorded"); }
        catch (e: any) { say(e.message); }
      }}>Record consent</button>
    </>
  );
}

/* ───────── Integration health ───────── */
function Health() {
  const { data, isLoading, refetch, isFetching } = useQuery({ queryKey: ["health"], queryFn: () => get("integrations/health") });
  if (isLoading) return <p>Checking…</p>;
  return (
    <div className="admin">
      <div className="between">
        <h2 className="!text-3xl">Integration Health</h2>
        <button type="button" className="outline-btn" onClick={() => refetch()}><RefreshCw size={15} className={isFetching ? "animate-spin" : ""} /> Refresh</button>
      </div>
      <div className="admin-table">
        <table>
          <thead><tr><th>Area</th><th>Integration</th><th>Status</th><th>Detail</th></tr></thead>
          <tbody>
            {data.checks.map((c: any) => <tr key={c.name}><td>{c.group}</td><td>{c.name}</td><td><Badge s={c.status} /></td><td><small>{c.detail}</small></td></tr>)}
          </tbody>
        </table>
      </div>
      <small>Checked {when(data.checkedAt)} from stored sync results; nothing here is assumed or simulated.</small>
    </div>
  );
}

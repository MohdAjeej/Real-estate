"use client";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { BedDouble, Bath, Maximize, Map as MapIcon, List, Columns2, PenLine, X, Satellite, Search, LocateFixed, Eye, SlidersHorizontal } from "lucide-react";
import { MapCanvas, MapUnavailable, mapsKey, openStreetView, findPlace, useDebounced, type MapMarker } from "./map";
import { Save } from "./market";
import { request, useNotice } from "./site";
import { money, types } from "@/lib/data";
import { municipalities, amenityTypes, defaultView, type Point } from "@/lib/geo";

type Bounds = { north: number; south: number; east: number; west: number };
type Row = {
  id: string; slug: string; title: string; address: string; city: string; type: string; purpose: string; status: string;
  price: number; beds: number; baths: number; size: number; parking: number; photos: string[]; lat: number; lng: number;
  openAt: string | null; created: string; demo?: boolean; mls: string | null; attribution: string | null; listingBrokerage: string | null;
};
const filterKeys = ["purpose", "type", "min", "max", "beds", "baths", "size", "parking", "status", "open", "new", "sort", "q"] as const;
const round = (n: number) => Math.round(n * 1e5) / 1e5;
function initialBounds(initial: Record<string, string>): Bounds | null {
  const values = [initial.north, initial.south, initial.east, initial.west].map(Number);
  if (!values.every(Number.isFinite)) return null;
  const [north, south, east, west] = values;
  if (north < south || north > 90 || south < -90 || east > 180 || west < -180) return null;
  return { north, south, east, west };
}

export function MapExplorer({ initial }: { initial: Record<string, string> }) {
  const say = useNotice((s) => s.say);
  const [filters, setFilters] = useState<Record<string, string>>(() => ({
    purpose: "Buy",
    ...Object.fromEntries(filterKeys.filter((k) => initial[k]).map((k) => [k, initial[k]])),
  }));
  const start = initial.city && municipalities[initial.city] ? municipalities[initial.city] : null;
  const [view, setView] = useState<"split" | "map" | "list">((initial.view as any) === "list" ? "list" : "split");
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [applied, setApplied] = useState<Bounds | null>(() => initialBounds(initial));
  const [urlView, setUrlView] = useState(() => {
    const lat = Number(initial.centerLat), lng = Number(initial.centerLng), zoom = Number(initial.zoom);
    return Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(zoom)
      ? { center: { lat, lng }, zoom }
      : { center: { lat: defaultView.lat, lng: defaultView.lng }, zoom: defaultView.zoom };
  });
  const [auto, setAuto] = useState(true);
  const [moved, setMoved] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [polygon, setPolygon] = useState<Point[] | null>(() =>
    initial.polygon ? initial.polygon.split(";").map((p) => p.split(",").map(Number)).map(([lat, lng]) => ({ lat, lng })) : null,
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [layers, setLayers] = useState<string[]>([]);
  const [camera, setCamera] = useState<{ center: Point; zoom: number } | undefined>(() => {
    const lat = Number(initial.centerLat), lng = Number(initial.centerLng), zoom = Number(initial.zoom);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(zoom)) return { center: { lat, lng }, zoom };
    return start ? { center: start, zoom: start.zoom } : undefined;
  });
  const [place, setPlace] = useState(initial.where || "");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef<google.maps.Map | null>(null);
  const mapEnabled = Boolean(mapsKey && mapReady);
  const debounced = useDebounced(filters, 300);
  const debouncedApplied = useDebounced(applied, 300);
  const mapSearchActive = Boolean(mapEnabled && (debouncedApplied || polygon));

  const params = useMemo(() => {
    const p: Record<string, string> = { ...debounced, page: String(page) };
    if (polygon) p.polygon = polygon.map((x) => round(x.lat) + "," + round(x.lng)).join(";");
    else if (debouncedApplied && mapEnabled) Object.assign(p, { north: String(round(debouncedApplied.north)), south: String(round(debouncedApplied.south)), east: String(round(debouncedApplied.east)), west: String(round(debouncedApplied.west)) });
    if (mapEnabled) {
      p.zoom = String(Math.round(urlView.zoom));
      p.centerLat = String(round(urlView.center.lat));
      p.centerLng = String(round(urlView.center.lng));
    }
    return p;
  }, [debounced, debouncedApplied, polygon, page, urlView, mapEnabled]);
  const apiParams = useMemo(() => {
    const query = { ...params };
    delete query.centerLat;
    delete query.centerLng;
    return { ...query, ...(selected ? { selected } : {}) };
  }, [params, selected]);

  // Use the regular listing endpoint until the map has loaded and supplied an area.
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ["map", apiParams, mapSearchActive],
    queryFn: ({ signal }) => request((mapSearchActive ? "properties/map?" : "properties/search?") + new URLSearchParams(apiParams), undefined, { signal }),
    placeholderData: keepPreviousData,
  });
  const rows: Row[] = data?.rows || [];
  const markers: MapMarker[] = useMemo(
    () => (data?.markers || []).map((m: any) => ({ id: m.id, slug: m.slug, lat: m.lat, lng: m.lng, price: m.price, purpose: m.purpose, status: m.status, approximate: m.approximate, count: m.count })),
    [data],
  );
  const pick = data?.selected || rows.find((r) => r.id === selected);

  // Shareable URL.
  useEffect(() => {
    const p = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
    if (view !== "split") p.set("view", view);
    history.replaceState(null, "", "/properties/map" + (p.toString() ? "?" + p : ""));
  }, [params, view]);

  const onIdle = useCallback(
    (b: Bounds, nextZoom: number, center: Point) => {
      setBounds(b);
      setUrlView({ center, zoom: nextZoom });
      if (auto || !applied) {
        setApplied(b);
        setPage(1);
        setMoved(false);
      } else setMoved(true);
    },
    [auto, applied],
  );
  const set = (k: string, v: string) => {
    setFilters((f) => {
      const n = { ...f };
      if (v) n[k] = v;
      else delete n[k];
      return n;
    });
    setPage(1);
  };
  async function locate(e?: React.FormEvent) {
    e?.preventDefault();
    const text = place.trim();
    if (!text) return;
    set("q", text);
    const city = Object.keys(municipalities).find((c) => c.toLowerCase() === text.toLowerCase());
    if (city) return setCamera({ center: municipalities[city], zoom: municipalities[city].zoom });
    if (!mapsKey) return set("q", text);
    try {
      const r = await findPlace(text);
      if (r) {
        const v = r.geometry.viewport;
        if (v && mapRef.current) mapRef.current.fitBounds(v);
        else setCamera({ center: { lat: r.geometry.location.lat(), lng: r.geometry.location.lng() }, zoom: 15 });
        return;
      }
    } catch {
      // A listing reference such as an MLS number is not a geocodable address.
    }
    try {
      const result = await request("properties/search?" + new URLSearchParams({ q: text, page: "1" }));
      const match = (result.rows || []).find((row: Row) => Number.isFinite(row.lat) && Number.isFinite(row.lng));
      if (match) {
        setCamera({ center: { lat: match.lat, lng: match.lng }, zoom: 16 });
        setSelected(match.id);
      } else {
        say("No published property matched that search");
      }
    } catch {
      say("Location and property search is unavailable");
    }
  }
  const select = (k: string, label: string, opts: string[], any = "Any") => (
    <label className="mf">
      <span>{label}</span>
      <select value={filters[k] || ""} onChange={(e) => set(k, e.target.value)}>
        <option value="">{any}</option>
        {opts.map((o) => (
          <option key={o} value={o.replace(/\+$/, "")}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );

  const map = mapsKey ? (
    <MapCanvas
      markers={markers}
      center={camera?.center}
      zoom={camera?.zoom}
      height="100%"
      selected={selected}
      hovered={hovered}
      onSelect={(id) => setSelected(id)}
      onIdle={onIdle}
      drawing={drawing}
      polygon={polygon}
      onPolygon={(p) => {
        setPolygon(p);
        setDrawing(false);
        setPage(1);
      }}
      amenities={layers}
      satellite={satellite}
      serverClusters={!!data?.serverClusters}
      onReady={(m) => { mapRef.current = m; setMapReady(true); }}
      onError={() => { mapRef.current = null; setMapReady(false); }}
      label="Interactive property map"
    />
  ) : (
    <MapUnavailable height="100%" query={place || filters.q || "Brampton, Ontario"} />
  );

  return (
    <div className={"explorer view-" + view}>
      <form className="explorer-bar" onSubmit={locate}>
        <label className="explorer-search">
          <Search size={18} aria-hidden />
          <input aria-label="City, address, neighbourhood or postal code" placeholder="City, address, neighbourhood or postal code" value={place} onChange={(e) => setPlace(e.target.value)} list="gta" />
          <datalist id="gta">
            {Object.keys(municipalities).map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <div className="seg" role="group" aria-label="Buy or rent">
          {["Buy", "Rent"].map((p) => (
            <button type="button" key={p} aria-pressed={filters.purpose === p} onClick={() => set("purpose", p)}>
              {p}
            </button>
          ))}
        </div>
        <button type="button" className="outline-btn mf-toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={16} /> Filters
        </button>
        <div className={"explorer-filters" + (showFilters ? " open" : "")}>
          {select("type", "Type", types)}
          <label className="mf">
            <span>Min price</span>
            <input inputMode="numeric" placeholder="No min" value={filters.min || ""} onChange={(e) => set("min", e.target.value.replace(/\D/g, ""))} />
          </label>
          <label className="mf">
            <span>Max price</span>
            <input inputMode="numeric" placeholder="No max" value={filters.max || ""} onChange={(e) => set("max", e.target.value.replace(/\D/g, ""))} />
          </label>
          {select("beds", "Beds", ["1+", "2+", "3+", "4+", "5+"])}
          {select("baths", "Baths", ["1+", "2+", "3+", "4+"])}
          {select("size", "Min ft²", ["500", "800", "1000", "1500", "2000", "3000"])}
          {select("parking", "Parking", ["1+", "2+", "3+"])}
          {select("status", "Status", ["Pending", "Sold", "Leased"], "Active")}
          {select("sort", "Sort", ["Lowest", "Highest"], "Newest")}
          <label className="mf-check">
            <input type="checkbox" checked={!!filters.open} onChange={(e) => set("open", e.target.checked ? "1" : "")} /> Open houses
          </label>
          <label className="mf-check">
            <input type="checkbox" checked={!!filters.new} onChange={(e) => set("new", e.target.checked ? "1" : "")} /> New (7 days)
          </label>
        </div>
        <div className="seg" role="group" aria-label="Layout">
          <button type="button" aria-pressed={view === "split"} onClick={() => setView("split")} title="Map and list">
            <Columns2 size={16} />
            <span className="sr-only">Map and list</span>
          </button>
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")} title="Map only">
            <MapIcon size={16} />
            <span className="sr-only">Map</span>
          </button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} title="List only">
            <List size={16} />
            <span className="sr-only">List</span>
          </button>
        </div>
      </form>

      <div className="explorer-body">
        <section className="explorer-map" aria-label="Map">
          {map}
          {mapEnabled && (
            <div className="map-tools">
              <button type="button" aria-pressed={satellite} onClick={() => setSatellite(!satellite)}>
                <Satellite size={15} /> {satellite ? "Map" : "Satellite"}
              </button>
              {polygon ? (
                <button type="button" onClick={() => setPolygon(null)}>
                  <X size={15} /> Clear boundary
                </button>
              ) : (
                <button type="button" aria-pressed={drawing} onClick={() => setDrawing(!drawing)}>
                  <PenLine size={15} /> {drawing ? "Cancel drawing" : "Draw area"}
                </button>
              )}
              <label className="map-auto">
                <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Search as map moves
              </label>
              <details className="map-layers">
                <summary>Nearby</summary>
                {Object.keys(amenityTypes).map((a) => (
                  <label key={a}>
                    <input type="checkbox" checked={layers.includes(a)} onChange={(e) => setLayers(e.target.checked ? [...layers, a] : layers.filter((x) => x !== a))} /> {a}
                  </label>
                ))}
              </details>
            </div>
          )}
          {drawing && <div className="map-hint">Click to add points. Double-click to finish the boundary.</div>}
          {moved && !auto && !polygon && (
            <button type="button" className="gold search-area" onClick={() => { setApplied(bounds); setMoved(false); setPage(1); }}>
              <LocateFixed size={16} /> Search this area
            </button>
          )}
          {pick && (
            <article className="map-card" aria-live="polite">
              <button type="button" className="map-card-close" aria-label="Close preview" onClick={() => setSelected(null)}>
                <X size={16} />
              </button>
              <Link href={"/property/" + pick.slug}>
                <img src={pick.photos[0]} alt={pick.title} />
              </Link>
              <div>
                <div className="between">
                  <b className="text-xl">
                    {money(pick.price)}
                    {pick.purpose === "Rent" ? "/mo" : ""}
                  </b>
                  <Save id={pick.id} />
                </div>
                <div>{pick.address}, {pick.city}</div>
                <small>
                  {pick.beds} bd · {pick.baths} ba · {pick.size ? pick.size.toLocaleString("en-CA") + " ft² · " : ""}{pick.type}
                </small>
                {pick.listingBrokerage && <small className="block">Listing brokerage: {pick.listingBrokerage}</small>}
                <div className="tools !mt-2">
                  <Link className="btn !py-2 !px-4" href={"/property/" + pick.slug}>
                    Property details
                  </Link>
                  {mapRef.current && (
                    <button type="button" className="outline-btn !py-2 !px-4" onClick={async () => { if (!(await openStreetView(mapRef.current!, { lat: pick.lat, lng: pick.lng }))) say("Street View is not available at this location"); }}>
                      <Eye size={15} /> Street View
                    </button>
                  )}
                </div>
              </div>
            </article>
          )}
        </section>

        <section className="explorer-list" aria-label="Results" aria-busy={isFetching}>
          <div className="between explorer-count">
            <b>
              {error ? "Results unavailable" : data ? data.total.toLocaleString("en-CA") + (data.truncated ? "+" : "") + (data.total === 1 ? " property" : " properties") : "Loading…"}
              {mapEnabled && !polygon ? " in this area" : polygon ? " in your boundary" : ""}
            </b>
            {isFetching && <small>Updating…</small>}
          </div>
          {error && (
            <div className="panel" role="alert">
              <b>We couldn’t update these results.</b>
              <p className="text-sm">Check your connection and try again.</p>
              <button type="button" className="outline-btn" onClick={() => void refetch()}>Retry search</button>
            </div>
          )}
          {mapsKey && data && data.total === 0 && (
            <div className="panel">
              No listings with a published location match here. Zoom out, move the map or relax your filters.
              {" "}
              <Link className="underline" href={"/properties?" + new URLSearchParams(filters)}>
                See all matching listings
              </Link>
            </div>
          )}
          {!mapsKey && (
            <p className="text-sm">
              Map search is not configured on this site yet, so results below use your filters without a map area.
            </p>
          )}
          <div className="explorer-cards">
            {rows.map((x) => (
              <article
                key={x.id}
                className={"property mini" + (selected === x.id ? " is-selected" : "")}
                onMouseEnter={() => setHovered(x.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(x.id)}
              >
                <div className="picture">
                  <Link href={"/property/" + x.slug}>
                    <img src={x.photos[0]} alt={x.title} loading="lazy" />
                  </Link>
                  <div className="flag">{x.demo ? "Illustrative example" : x.status !== "Active" ? x.status : x.purpose === "Rent" ? "For rent" : "For sale"}</div>
                  <Save id={x.id} />
                </div>
                <div className="prop-info">
                  <h3>
                    {money(x.price)}
                    {x.purpose === "Rent" ? "/mo" : ""}
                  </h3>
                  <Link href={"/property/" + x.slug}>{x.address}, {x.city}</Link>
                  <div className="tools">
                    <BedDouble size={16} /> {x.beds} <Bath size={16} /> {x.baths} {x.size > 0 && (<><Maximize size={14} /> {x.size.toLocaleString("en-CA")} ft²</>)}
                  </div>
                  {mapEnabled && x.lat != null && (
                    <button type="button" className="underline text-sm" onClick={() => { setSelected(x.id); setCamera({ center: { lat: x.lat, lng: x.lng }, zoom: 16 }); }}>
                      Show on map
                    </button>
                  )}
                  {x.attribution && <small className="block attribution">{x.listingBrokerage ? "Listing brokerage: " + x.listingBrokerage : ""}</small>}
                </div>
              </article>
            ))}
          </div>
          {data && data.pages > 1 && (
            <div className="tools">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
              <span>Page {page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
            </div>
          )}
          <small className="block mt-6">
            Prices in CAD. Only listings with an authorized, published location appear on the map. Listing information is provided by the listing brokerage or the authorized data source shown on each listing.
          </small>
        </section>
      </div>
    </div>
  );
}

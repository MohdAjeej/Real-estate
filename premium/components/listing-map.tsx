"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Eye, Maximize2 } from "lucide-react";
import { MapCanvas, MapUnavailable, mapsKey, openStreetView, shortPrice, type MapMarker } from "./map";
import { request, useNotice } from "./site";
import { money } from "@/lib/data";
import { amenityTypes, type Point } from "@/lib/geo";

/**
 * Compact interactive map for existing pages. Plots only listings returned by
 * /api/v1/properties/map (authorized coordinates, never demo records).
 */
export function ListingMap({
  query = {},
  height = 420,
  center,
  zoom,
  explore = "/properties/map",
  emptyText = "No listings with a published location are available here yet.",
  label = "Property map",
}: {
  query?: Record<string, string>;
  height?: number;
  center?: Point;
  zoom?: number;
  explore?: string;
  emptyText?: string;
  label?: string;
}) {
  const say = useNotice((s) => s.say);
  const [selected, setSelected] = useState<string | null>(null);
  const map = useRef<google.maps.Map | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["listing-map", query],
    queryFn: () => request("properties/map?" + new URLSearchParams({ ...query, limit: "500" })),
    enabled: !!mapsKey,
  });
  const rows: any[] = data?.rows || [];
  const markers: MapMarker[] = useMemo(() => (data?.markers || []).map((m: any) => ({ ...m })), [data]);
  const pick = (data?.markers || []).find((m: any) => m.id === selected);
  const card = rows.find((r) => r.id === selected);
  if (!mapsKey) return <MapUnavailable height={height} query={query.city ? query.city + ", Ontario" : "Brampton, Ontario"} />;
  return (
    <div className="listing-map">
      <MapCanvas
        markers={markers}
        center={center}
        zoom={zoom}
        fit={!center && markers.length > 0}
        height={height}
        selected={selected}
        onSelect={(id) => setSelected(id)}
        onReady={(m) => (map.current = m)}
        label={label}
      />
      {!isLoading && data && markers.length === 0 && <div className="gmap-note">{emptyText}</div>}
      {pick && (
        <article className="map-card">
          {card && <img src={card.photos[0]} alt={card.title} />}
          <div>
            <b className="text-lg">{shortPrice(pick.price, pick.purpose)}</b> {pick.status !== "Active" && <small>· {pick.status}</small>}
            {card && (
              <>
                <div>{card.address}, {card.city}</div>
                <small>{card.beds} bd · {card.baths} ba · {card.type}</small>
              </>
            )}
            <div className="tools !mt-2">
              <Link className="btn !py-2 !px-4" href={"/property/" + pick.slug}>Details</Link>
              <button type="button" className="outline-btn !py-2 !px-4" onClick={async () => map.current && !(await openStreetView(map.current, pick)) && say("Street View is not available here")}>
                <Eye size={15} /> Street View
              </button>
            </div>
          </div>
        </article>
      )}
      <Link href={explore + (Object.keys(query).length ? "?" + new URLSearchParams(query) : "")} className="map-expand">
        <Maximize2 size={15} /> Open full map
      </Link>
    </div>
  );
}

/** Property detail: exact or permitted location, Street View and nearby amenities. */
export function PropertyLocationMap({ id, price, purpose }: { id: string; price: number; purpose: string }) {
  const say = useNotice((s) => s.say);
  const [layers, setLayers] = useState<string[]>(["Schools", "Transit"]);
  const map = useRef<google.maps.Map | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ["loc", id], queryFn: () => request("properties/" + id + "/location") });
  if (isLoading) return <div className="gmap" style={{ height: 380 }}><div className="gmap-loading">Loading location…</div></div>;
  if (!data || data.display === "Hidden" || data.lat == null)
    return <div className="panel my-6">{data?.note || "Location available on request."}</div>;
  if (!mapsKey) return <MapUnavailable height={380} query={data.address} />;
  const at = { lat: data.lat, lng: data.lng };
  return (
    <div className="my-6">
      <div className="listing-map">
        <MapCanvas
          markers={[{ id, lat: at.lat, lng: at.lng, price, purpose, approximate: data.display === "Approximate" }]}
          center={at}
          zoom={data.display === "Approximate" ? 14 : 16}
          height={380}
          cluster={false}
          amenities={layers}
          onReady={(m) => (map.current = m)}
          label="Property location and nearby amenities"
        />
        <button type="button" className="map-expand" onClick={async () => map.current && !(await openStreetView(map.current, at)) && say("Street View is not available at this location")}>
          <Eye size={15} /> Street View
        </button>
      </div>
      <div className="tools" role="group" aria-label="Nearby amenities">
        {Object.keys(amenityTypes).map((a) => (
          <label key={a} className="chip">
            <input type="checkbox" checked={layers.includes(a)} onChange={(e) => setLayers(e.target.checked ? [...layers, a] : layers.filter((x) => x !== a))} /> {a}
          </label>
        ))}
      </div>
      {data.note && <small>{data.note}</small>}
      <small className="block">Nearby places from Google Maps within about 2 km. Confirm school boundaries with the school board.</small>
    </div>
  );
}

/** Communities: municipality labels with live inventory counts, optional boundary highlight. */
export function CommunityMap({ focus, height = 460 }: { focus?: string; height?: number }) {
  const { data } = useQuery({ queryKey: ["communities-map"], queryFn: () => request("communities/map") });
  const list: any[] = data?.communities || [];
  const current = list.find((c) => c.name === focus);
  const markers: MapMarker[] = useMemo(
    () =>
      (focus ? list.filter((c) => c.name === focus) : list).map((c) => ({
        id: c.slug,
        slug: c.slug,
        lat: c.center.lat,
        lng: c.center.lng,
        kind: "community" as const,
        label: c.name + (c.forSale + c.forRent ? " · " + (c.forSale + c.forRent) : ""),
      })),
    [list, focus],
  );
  if (!mapsKey) return <MapUnavailable height={height} query={(focus || "Brampton") + ", Ontario"} />;
  return (
    <div className="listing-map">
      <MapCanvas
        markers={markers}
        center={current ? current.center : undefined}
        zoom={current ? current.zoom : 9}
        height={height}
        cluster={false}
        boundaryPlace={focus}
        amenities={focus ? ["Parks", "Schools"] : []}
        onSelect={(slug) => slug && !focus && (location.href = "/communities/" + slug)}
        label="Greater Toronto Area communities"
      />
      <small className="block mt-2">
        Labels show each municipality and the number of active listings in our inventory. {focus ? "Boundary shading appears when the map style supports it." : "Select a community to explore."}
      </small>
    </div>
  );
}

/** About: office location from configuration (never invented). */
export function OfficeMap({ lat, lng, name, address }: { lat: number | null; lng: number | null; name: string; address: string | null }) {
  // Without coordinates or a Maps JS key, show Google's address-based embed.
  if (lat == null || lng == null || !mapsKey)
    return (
      <div className="office-map">
        <iframe
          title={"Map showing " + name}
          src={"https://www.google.com/maps?output=embed&q=" + encodeURIComponent(address || name)}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        {address && <small className="block mt-2">{address}</small>}
      </div>
    );
  return (
    <div className="listing-map">
      <MapCanvas markers={[{ id: "office", lat, lng, kind: "office", label: name }]} center={{ lat, lng }} zoom={15} height={360} cluster={false} label="Office location" />
      {address && <small className="block mt-2">{address}</small>}
    </div>
  );
}
export { money };

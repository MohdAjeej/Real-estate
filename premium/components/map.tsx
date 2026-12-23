"use client";
/// <reference types="google.maps" />
import { useCallback, useEffect, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Polygon,
  useMap,
  useMapsLibrary,
  type AdvancedMarkerRef,
} from "@vis.gl/react-google-maps";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import { amenityTypes, defaultView, type Point } from "@/lib/geo";
import { MapPin } from "lucide-react";

/** Google Maps browser key: restrict it to this site's HTTP referrers. */
export const mapsKey = process.env.NEXT_PUBLIC_MAPS_KEY || "";
const mapId = process.env.NEXT_PUBLIC_MAPS_MAP_ID || "DEMO_MAP_ID";

export type MapMarker = {
  id: string;
  slug?: string;
  lat: number;
  lng: number;
  price?: number;
  purpose?: string;
  status?: string;
  label?: string;
  kind?: "listing" | "office" | "community";
  approximate?: boolean;
  /** The exact number of properties represented by this server cluster. */
  count?: number;
};

export function shortPrice(price: number, purpose?: string) {
  const s =
    price >= 1e6
      ? "$" + (price / 1e6).toFixed(price >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M"
      : price >= 1e4
        ? "$" + Math.round(price / 1e3) + "K"
        : "$" + Math.round(price).toLocaleString("en-CA");
  return purpose === "Rent" ? s + "/mo" : s;
}

type Bounds = { north: number; south: number; east: number; west: number };
type ConcreteMarker = NonNullable<AdvancedMarkerRef>;
type Props = {
  markers: MapMarker[];
  center?: Point;
  zoom?: number;
  fit?: boolean;
  height?: number | string;
  selected?: string | null;
  hovered?: string | null;
  onSelect?: (id: string | null, at?: Point) => void;
  onIdle?: (bounds: Bounds, zoom: number, center: Point) => void;
  drawing?: boolean;
  polygon?: Point[] | null;
  onPolygon?: (points: Point[] | null) => void;
  amenities?: string[];
  satellite?: boolean;
  cluster?: boolean;
  /** Highlight a locality boundary (requires an Advanced Maps ID). */
  boundaryPlace?: string;
  onReady?: (map: google.maps.Map) => void;
  onError?: (reason: string) => void;
  className?: string;
  label?: string;
  /** Set when markers already contain database-derived cluster counts. */
  serverClusters?: boolean;
};

function MapPinMarker({
  marker,
  selected,
  hovered,
  onSelect,
  register,
}: {
  marker: MapMarker;
  selected?: string | null;
  hovered?: string | null;
  onSelect?: Props["onSelect"];
  register: (id: string, ref: AdvancedMarkerRef) => void;
}) {
  const map = useMap();
  const ref = useCallback((instance: AdvancedMarkerRef | null) => register(marker.id, instance), [marker.id, register]);
  const isCluster = (marker.count || 1) > 1;
  const price = marker.label || (marker.price != null ? shortPrice(marker.price, marker.purpose) : "Location");
  const accessible = isCluster
    ? `${marker.count} properties`
    : `${price}${marker.approximate ? ", approximate location" : ""}`;
  return (
    <AdvancedMarker
      ref={ref}
      position={{ lat: marker.lat, lng: marker.lng }}
      title={accessible}
      zIndex={marker.id === selected || marker.id === hovered ? 2000 : undefined}
      onClick={() => {
        if (isCluster) {
          if (!map) return;
          map.panTo({ lat: marker.lat, lng: marker.lng });
          map.setZoom(Math.min(21, (map.getZoom() || defaultView.zoom) + 2));
          return;
        }
        onSelect?.(marker.id, { lat: marker.lat, lng: marker.lng });
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className={
          (isCluster ? "cluster" : "pin") +
          (!isCluster && marker.kind === "office" ? " pin-office" : "") +
          (!isCluster && marker.kind === "community" ? " pin-community" : "") +
          (!isCluster && marker.status && marker.status !== "Active" ? " pin-muted" : "") +
          (!isCluster && (marker.id === selected || marker.id === hovered) ? " pin-active" : "")
        }
      >
        {isCluster ? marker.count : price}
      </button>
    </AdvancedMarker>
  );
}

function MapSurface({
  markers,
  center,
  zoom,
  fit = false,
  selected,
  hovered,
  onSelect,
  onIdle,
  drawing = false,
  polygon,
  onPolygon,
  amenities = [],
  satellite = false,
  cluster = true,
  boundaryPlace,
  onReady,
  label,
  serverClusters = false,
}: Omit<Props, "height" | "className" | "onError">) {
  const map = useMap();
  const placesLibrary = useMapsLibrary("places");
  const markerRefs = useRef(new Map<string, ConcreteMarker>());
  const clusterer = useRef<MarkerClusterer | null>(null);
  const drawCallback = useRef(onPolygon);
  const idleCallback = useRef(onIdle);
  const readyCallback = useRef(onReady);
  const selectCallback = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [placesError, setPlacesError] = useState("");
  drawCallback.current = onPolygon;
  idleCallback.current = onIdle;
  readyCallback.current = onReady;
  selectCallback.current = onSelect;

  const register = useCallback((id: string, instance: AdvancedMarkerRef) => {
    if (instance) markerRefs.current.set(id, instance);
    else markerRefs.current.delete(id);
  }, []);

  useEffect(() => {
    if (!map) return;
    setReady(true);
    readyCallback.current?.(map);
    const clickListener = map.addListener("click", () => selectCallback.current?.(null));
    return () => clickListener.remove();
  }, [map]);

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(satellite ? "hybrid" : "roadmap");
  }, [map, satellite]);

  useEffect(() => {
    if (!map || !onIdle) return;
    const listener = map.addListener("idle", () => {
      const bounds = map.getBounds();
      const currentCenter = map.getCenter();
      if (!bounds || !currentCenter) return;
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      idleCallback.current?.(
        { north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() },
        map.getZoom() || defaultView.zoom,
        { lat: currentCenter.lat(), lng: currentCenter.lng() },
      );
    });
    return () => listener.remove();
  }, [map, onIdle]);

  // Use MarkerClusterer for normal viewport results. Large result sets arrive as
  // server clusters whose counts were computed from every matching database row.
  useEffect(() => {
    if (!map) return;
    clusterer.current?.clearMarkers(true);
    clusterer.current?.setMap(null);
    clusterer.current = null;
    if (!cluster || serverClusters || markers.length < 2) {
      for (const marker of markerRefs.current.values()) marker.map = map;
      return;
    }
    const instance = new MarkerClusterer({
      map,
      renderer: {
        render: ({ count, position }) => {
          const content = document.createElement("div");
          content.className = "cluster";
          content.textContent = count.toLocaleString("en-CA");
          content.setAttribute("aria-label", `${count} properties`);
          return new google.maps.marker.AdvancedMarkerElement({ position, content, zIndex: 1000 + count });
        },
      },
    });
    const clientMarkers = markers
      .filter((marker) => (marker.count || 1) === 1)
      .map((marker) => markerRefs.current.get(marker.id))
      .filter((marker): marker is ConcreteMarker => !!marker);
    instance.addMarkers(clientMarkers);
    clusterer.current = instance;
    return () => {
      instance.clearMarkers(true);
      instance.setMap(null);
    };
  }, [map, markers, cluster, serverClusters]);

  useEffect(() => {
    if (!map || !center || fit) return;
    map.panTo(center);
    if (zoom) map.setZoom(zoom);
  }, [map, center?.lat, center?.lng, zoom, fit]);

  useEffect(() => {
    if (!map || !fit || !markers.length) return;
    if (markers.length === 1) {
      map.setCenter({ lat: markers[0].lat, lng: markers[0].lng });
      map.setZoom(zoom || 15);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    markers.forEach((marker) => bounds.extend({ lat: marker.lat, lng: marker.lng }));
    map.fitBounds(bounds, 48);
  }, [map, markers, fit, zoom]);

  useEffect(() => {
    if (!map || !drawing) return;
    let cancelled = false;
    let draw: import("terra-draw").TerraDraw | null = null;
    void Promise.all([import("terra-draw"), import("terra-draw-google-maps-adapter")]).then(([terra, adapterModule]) => {
      if (cancelled) return;
      draw = new terra.TerraDraw({
        adapter: new adapterModule.TerraDrawGoogleMapsAdapter({ map, lib: google.maps }),
        modes: [new terra.TerraDrawPolygonMode()],
      });
      draw.on("finish", (id) => {
        const feature = draw?.getSnapshotFeature(id);
        if (!feature || feature.geometry.type !== "Polygon") return;
        const ring = feature.geometry.coordinates[0];
        const points = ring.map(([lng, lat]) => ({ lat, lng }));
        if (points.length > 1 && points[0].lat === points.at(-1)?.lat && points[0].lng === points.at(-1)?.lng) points.pop();
        if (points.length >= 3) drawCallback.current?.(points);
      });
      draw.start();
      draw.setMode("polygon");
    }).catch(() => setPlacesError("Boundary drawing could not start. Please try again."));
    return () => {
      cancelled = true;
      draw?.stop();
    };
  }, [map, drawing]);

  useEffect(() => {
    if (!map || !placesLibrary || !amenities.length) return;
    let cancelled = false;
    const overlays: google.maps.marker.AdvancedMarkerElement[] = [];
    void (async () => {
      try {
        const current = map.getCenter();
        if (!current) return;
        for (const category of amenities) {
          const { places } = await placesLibrary.Place.searchNearby({
            fields: ["displayName", "location", "formattedAddress"],
            locationRestriction: { center: current, radius: 2000 },
            includedPrimaryTypes: amenityTypes[category],
            maxResultCount: 15,
          });
          if (cancelled) return;
          for (const place of places) {
            if (!place.location) continue;
            const content = document.createElement("div");
            content.className = "amenity amenity-" + category.toLowerCase();
            content.textContent = category[0];
            content.title = (place.displayName || category) + (place.formattedAddress ? " · " + place.formattedAddress : "");
            overlays.push(new google.maps.marker.AdvancedMarkerElement({ map, position: place.location, content, title: content.title }));
          }
        }
      } catch {
        setPlacesError("Nearby places are unavailable. Enable Places API (New) for this key.");
      }
    })();
    return () => {
      cancelled = true;
      overlays.forEach((overlay) => (overlay.map = null));
    };
  }, [map, placesLibrary, amenities.join(",")]);

  useEffect(() => {
    if (!map || !placesLibrary || !boundaryPlace) return;
    let cancelled = false;
    void placesLibrary.Place.searchByText({
      textQuery: boundaryPlace + ", Ontario, Canada",
      fields: ["id", "viewport"],
      includedType: "locality",
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const place = places[0];
        if (!place) return;
        if (place.viewport) map.fitBounds(place.viewport, 24);
        const layer = map.getFeatureLayer(google.maps.FeatureType.LOCALITY);
        if (!layer.isAvailable) return;
        layer.style = (feature: any) =>
          feature.feature.placeId === place.id
            ? { strokeColor: "#0d2339", strokeWeight: 2.5, fillColor: "#dec291", fillOpacity: 0.12 }
            : null;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [map, placesLibrary, boundaryPlace]);

  return (
    <>
      <GoogleMap
        defaultCenter={{ lat: center?.lat ?? defaultView.lat, lng: center?.lng ?? defaultView.lng }}
        defaultZoom={zoom ?? defaultView.zoom}
        mapId={mapId}
        gestureHandling="greedy"
        clickableIcons={false}
        streetViewControl
        fullscreenControl
        mapTypeControl={false}
        zoomControl
        style={{ width: "100%", height: "100%" }}
      >
        {polygon && polygon.length >= 3 && !drawing && (
          <Polygon
            paths={polygon}
            clickable={false}
            strokeColor="#0d2339"
            strokeWeight={2}
            fillColor="#dec291"
            fillOpacity={0.18}
          />
        )}
        {markers.map((marker) => (
          <MapPinMarker key={marker.id} marker={marker} selected={selected} hovered={hovered} onSelect={onSelect} register={register} />
        ))}
      </GoogleMap>
      {!ready && <div className="gmap-loading">Loading map…</div>}
      {placesError && <div className="gmap-note">{placesError}</div>}
    </>
  );
}

export function MapCanvas({ height = 420, className = "", label = "Property map", onError, ...props }: Props) {
  const [error, setError] = useState("");
  const fail = (reason: string) => {
    setError(reason);
    onError?.(reason);
  };
  if (!mapsKey) return <MapUnavailable reason="Google Maps key not configured" height={height} />;
  if (error) return <MapUnavailable reason={error} height={height} />;
  return (
    <div className={"gmap " + className} style={{ height }}>
      <div className="gmap-canvas" role="application" aria-label={label}>
        <APIProvider
          apiKey={mapsKey}
          region="CA"
          language="en"
          libraries={["marker", "places", "geometry"]}
          onError={(reason) => fail(reason instanceof Error ? reason.message : "Google Maps failed to load")}
        >
          <MapSurface {...props} label={label} />
        </APIProvider>
      </div>
    </div>
  );
}

export function MapUnavailable({ reason, height = 340, query }: { reason?: string; height?: number | string; query?: string }) {
  return (
    <div className="mapcover map-unavailable" style={{ height }}>
      <div className="map-unavailable-card">
        <span className="map-unavailable-icon" aria-hidden="true"><MapPin size={20} /></span>
        <span className="eyebrow">Property map</span>
        <b>Live map unavailable</b>
        <p>
          {reason === "Google Maps key not configured" || !mapsKey
            ? "The Google Maps browser key has not been configured for this site yet. Listings remain available in list view."
            : reason}
        </p>
        <a className="map-unavailable-link" target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query || "Brampton, Ontario")}>
          <span>Open {query || "Brampton, Ontario"} in Google Maps</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  );
}

/** Street View at a point, if Google has imagery within 50 m. */
export async function openStreetView(map: google.maps.Map, at: Point) {
  const geometry = (await google.maps.importLibrary("geometry")) as google.maps.GeometryLibrary;
  const sv = new google.maps.StreetViewService();
  try {
    const { data } = await sv.getPanorama({ location: at, radius: 50, source: google.maps.StreetViewSource.OUTDOOR });
    const pano = map.getStreetView();
    const location = data.location?.latLng;
    if (!location) return false;
    pano.setPosition(location);
    pano.setPov({ heading: geometry.spherical.computeHeading(location, new google.maps.LatLng(at)), pitch: 0 });
    pano.setVisible(true);
    return true;
  } catch {
    return false;
  }
}

/** Geocode a free-text location (address, neighbourhood or postal code) within Canada. */
export async function findPlace(text: string) {
  if (!window.google?.maps) throw new Error("Google Maps is not ready");
  const geocoder = new google.maps.Geocoder();
  const { results } = await geocoder.geocode({ address: text, componentRestrictions: { country: "CA" }, region: "ca" });
  return results[0] || null;
}

export function useDebounced<T>(value: T, ms = 350) {
  const [v, set] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => set(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

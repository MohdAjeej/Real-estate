import { MapExplorer } from "@/components/map-explorer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Map search — Brampton & the Greater Toronto Area",
  description: "Search homes for sale and rent on an interactive map of Brampton, Toronto and the GTA. Draw an area, filter by price, beds and type, and explore nearby schools, transit and parks.",
  alternates: { canonical: "/properties/map" },
};

export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams;
  return (
    <div className="explorer-page">
      <h1 className="sr-only">Property map search</h1>
      <MapExplorer initial={Object.fromEntries(Object.entries(q).filter(([, v]) => typeof v === "string"))} />
    </div>
  );
}

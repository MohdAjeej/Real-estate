import { db, site, published } from "@/lib/db";
import { money } from "@/lib/data";
import { tourInclude } from "@/lib/tour-store";
import { embedUrl } from "@/lib/tours";
import { TourPlayer, type Tour } from "@/components/tour";
import { Inquiry } from "@/components/forms";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }> };
const load = async (slug: string) => {
  const p = await db.property.findFirst({ where: { ...published, slug } });
  if (!p || p.demo) return null;
  const tours = await db.propertyVirtualTour.findMany({
    where: { site, propertyId: p.id, published: true, authorized: true },
    orderBy: { order: "asc" },
    include: tourInclude,
  });
  return { p, tours };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return { title: "Virtual tour", robots: { index: false } };
  return {
    title: "Virtual tour — " + d.p.title,
    description: "Walk through " + d.p.address + ", " + d.p.city + " with video, 360° views and floor plans.",
    alternates: { canonical: "/properties/" + d.p.slug + "/virtual-tour" },
    ...(d.tours.length ? {} : { robots: { index: false } }),
  };
}

export default async function VirtualTourPage({ params }: Props) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { p, tours } = d;
  const price = money(Number(p.price)) + (p.purpose === "Rent" ? "/mo" : "");
  return (
    <div className="wrap py-10">
      <nav className="text-sm pb-4" aria-label="Breadcrumb">
        <Link href="/properties">Properties</Link> / <Link href={"/property/" + p.slug}>{p.title}</Link> / Virtual tour
      </nav>
      <div className="eyebrow">Virtual tour</div>
      <h1 className="!text-5xl">{p.address}, {p.city}</h1>
      {tours.length ? (
        <TourPlayer
          price={price}
          tours={JSON.parse(JSON.stringify(tours.map((t) => ({ ...t, embed: embedUrl(t.kind, t.url) })))) as Tour[]}
          property={{ id: p.id, slug: p.slug, title: p.title, address: p.address, city: p.city, price: Number(p.price), purpose: p.purpose, beds: p.beds, baths: Number(p.baths), size: p.size, photos: p.photos, attribution: p.attribution, listingBrokerage: p.listingBrokerage }}
        />
      ) : (
        <div className="panel my-8">
          A virtual tour has not been published for this property yet. <Link className="underline" href={"/property/" + p.slug}>View the listing photos</Link> or request a private viewing below.
        </div>
      )}
      <section id="enquire" className="pt-12 max-w-3xl">
        <h2 className="!text-4xl">Book a viewing or ask a question</h2>
        <Inquiry kind="Viewing" propertyId={p.id} city={p.city} />
      </section>
      <small className="block mt-8">Tours are supplied by the listing brokerage or seller with permission. Measurements and floor plans are approximate.</small>
    </div>
  );
}

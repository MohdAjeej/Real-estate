import Image from "next/image";
import { brand } from "@/lib/brand";
import { db, visible } from "@/lib/db";
import { CommunityMap, ListingMap } from "@/components/listing-map";
import { cities, slug as makeSlug, photos, money } from "@/lib/data";
import { search } from "@/lib/search";
import { Cards } from "@/components/market";
import Link from "next/link";
import { Metadata } from "next";
import { notFound } from "next/navigation";

const serialize = (x: any) => JSON.parse(JSON.stringify(x));

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return Object.keys(cities).map((city) => ({
    slug: makeSlug(city),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const city = Object.keys(cities).find((c) => makeSlug(c) === slug);
  
  if (!city) return { title: "Community Not Found" };

  return {
    title: `${city} Real Estate | Homes for Sale & Rent in ${city}`,
    description: cities[city].slice(0, 155),
    alternates: { canonical: `/communities/${slug}` },
  };
}

function Band({
  title,
  children,
  tag,
  cream = false,
  id,
}: {
  title: string;
  children: React.ReactNode;
  tag?: string;
  cream?: boolean;
  id?: string;
}) {
  return (
    <section className={"band " + (cream ? "cream" : "")} id={id}>
      <div className="wrap">
        {tag && <div className="eyebrow">{tag}</div>}
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default async function CommunityPage({ params }: Props) {
  const { slug } = await params;
  const city = Object.keys(cities).find((c) => makeSlug(c) === slug);

  if (!city) {
    notFound();
  }

  const description = cities[city];

  // Get properties for this city
  const forSale = await search({ city, purpose: "Buy" }, 6);
  const forRent = await search({ city, purpose: "Rent" }, 6);

  // Get statistics
  const stats = await db.property.aggregate({
    where: { ...visible, city, demo: false, purpose: "Buy" },
    _avg: { price: true },
    _count: true,
  });

  // Get nearby communities
  const allCities = Object.keys(cities);
  const currentIndex = allCities.indexOf(city);
  const nearby = allCities
    .filter((_, i) => i !== currentIndex)
    .slice(0, 3);

  const heroImages: Record<string, number> = {
    Toronto: 8,
    Mississauga: 12,
    Brampton: 7,
    Vaughan: 6,
    Markham: 2,
    "Richmond Hill": 10,
    Oakville: 3,
    Burlington: 4,
    Milton: 5,
    Pickering: 13,
    Ajax: 1,
    Whitby: 9,
    Oshawa: 3,
    Barrie: 0,
  };

  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <Image fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 56vw" src={photos(heroImages[city] || 8)} alt={city} />
        <div className="wrap">
          <div className="eyebrow">{brand().tradingName} · {city}</div>
          <h1>Discover {city}</h1>
          <p className="lead">{description}</p>
          <div className="tools">
            <Link href={`/properties?city=${encodeURIComponent(city)}`} className="btn">
              View All Properties
            </Link>
            <Link href="/consultation" className="outline-btn">
              Speak With a Local Agent
            </Link>
          </div>
        </div>
      </section>

      {/* Community Overview */}
      <Band title={`About ${city}`} tag="Community Overview">
        <p>{description}</p>
        {stats._count > 0 && (
          <div className="panel">
            <p>
              <strong>{stats._count} properties</strong> currently listed for sale in {city}.
            </p>
            {stats._avg.price && (
              <p>
                Average asking price: <strong>{money(Number(stats._avg.price))}</strong>
              </p>
            )}
            <p className="caption">
              Market data represents this brokerage's inventory only. Pricing and availability
              are subject to change.
            </p>
          </div>
        )}
      </Band>

      {/* Homes for Sale */}
      {forSale.rows.length > 0 && (
        <Band title={`Homes for Sale in ${city}`} tag="Buy" cream>
          <Cards items={serialize(forSale.rows)} />
          <div className="tools">
            <Link
              href={`/properties?city=${encodeURIComponent(city)}&purpose=Buy`}
              className="btn"
            >
              View All Homes for Sale in {city}
            </Link>
          </div>
        </Band>
      )}

      {/* Properties for Rent */}
      {forRent.rows.length > 0 && (
        <Band title={`Rental Properties in ${city}`} tag="Rent">
          <Cards items={serialize(forRent.rows)} />
          <div className="tools">
            <Link
              href={`/properties?city=${encodeURIComponent(city)}&purpose=Rent`}
              className="btn"
            >
              View All Rentals in {city}
            </Link>
          </div>
        </Band>
      )}

      {/* Lifestyle & Amenities */}
      <Band title={`${city} on the Map`} tag="Boundaries & Amenities" id="map">
        <CommunityMap focus={city} />
        <h3 className="pt-8">Listings in {city}</h3>
        <ListingMap query={{ city }} height={420} label={"Listings in " + city} emptyText={"No listings with a published location in " + city + " yet."} />
      </Band>
      <Band title={`Living in ${city}`} tag="Lifestyle & Amenities" cream>
        <div className="cards">
          <article className="panel">
            <h3>Transportation</h3>
            <p>
              Explore public transit options, GO stations, highway access, and local
              transportation for your daily commute.
            </p>
          </article>
          <article className="panel">
            <h3>Schools & Education</h3>
            <p>
              Research elementary schools, high schools, and educational facilities serving
              {city} residents.
            </p>
          </article>
          <article className="panel">
            <h3>Parks & Recreation</h3>
            <p>
              Discover local parks, trails, sports facilities, and recreational opportunities
              throughout the community.
            </p>
          </article>
          <article className="panel">
            <h3>Shopping & Dining</h3>
            <p>
              Explore shopping centers, local restaurants, cafes, and entertainment venues in
              {city}.
            </p>
          </article>
        </div>
      </Band>

      {/* Property Alerts */}
      <Band title={`${city} Property Alerts`} tag="Stay Updated">
        <p>
          Receive notifications when new properties become available in {city}.
        </p>
        <div className="tools">
          <Link
            href={`/properties?city=${encodeURIComponent(city)}`}
            className="btn"
          >
            Create Alert for {city}
          </Link>
        </div>
      </Band>

      {/* Nearby Communities */}
      <Band title="Explore Nearby Communities" tag="GTA Neighbourhoods" cream>
        <div className="cards">
          {nearby.map((nearbyCity, i) => (
            <Link
              key={nearbyCity}
              className="tile"
              href={"/communities/" + makeSlug(nearbyCity)}
            >
              <img
                loading="lazy"
                src={photos(heroImages[nearbyCity] || i + 1)}
                alt={nearbyCity}
              />
              <h3>{nearbyCity} →</h3>
            </Link>
          ))}
        </div>
        <div className="tools">
          <Link href="/communities" className="outline-btn">
            View All Communities
          </Link>
        </div>
      </Band>

      {/* FAQ */}
      <Band title={`${city} Frequently Asked Questions`} tag="Common Questions">
        <details>
          <summary>What types of properties are available in {city}?</summary>
          <p>
            {city} offers a variety of property types including detached houses, semi-detached
            homes, townhouses, and condominiums for both purchase and rent.
          </p>
        </details>
        <details>
          <summary>What is the average home price in {city}?</summary>
          <p>
            {stats._avg.price
              ? `Current average asking price is ${money(Number(stats._avg.price))} based on our active listings.`
              : "Contact an agent for current pricing information and market trends."}
          </p>
        </details>
        <details>
          <summary>How is the transit access in {city}?</summary>
          <p>
            {description.includes("GO")
              ? `${city} has GO Transit access providing connections to downtown Toronto and other GTA communities.`
              : `Explore local transit options and highway access for commuting to and from ${city}.`}
          </p>
        </details>
        <details>
          <summary>Can I schedule a property viewing in {city}?</summary>
          <p>
            Yes, click on any property listing and use the "Request a Viewing" button to schedule
            an appointment with an agent.
          </p>
        </details>
      </Band>

      {/* Final CTA */}
      <Band title={`Find Your Home in ${city}`} cream>
        <p>
          Ready to explore properties in {city}? Browse available listings or speak with a
          local agent today.
        </p>
        <div className="tools">
          <Link
            href={`/properties?city=${encodeURIComponent(city)}`}
            className="btn"
          >
            Browse {city} Properties
          </Link>
          <Link href="/consultation" className="outline-btn">
            Book a Consultation
          </Link>
        </div>
      </Band>
    </>
  );
}

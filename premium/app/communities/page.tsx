import Image from "next/image";
import { brand } from "@/lib/brand";
import { db, visible } from "@/lib/db";
import { CommunityMap } from "@/components/listing-map";
import { cities, slug, photos } from "@/lib/data";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brampton & GTA Communities | Neighbourhood Guide",
  description: "Compare neighbourhoods in Brampton and the Greater Toronto Area, with local amenities, transit and homes for sale.",
  alternates: { canonical: "/communities" },
};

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

export default async function CommunitiesPage() {
  // Get property counts for each city
  const cityCounts = await Promise.all(
    Object.keys(cities).map(async (city) => {
      const count = await db.property.count({
        where: { ...visible, city, demo: false },
      });
      return { city, count };
    })
  );

  const cityImages = [8, 12, 7, 6, 2, 10, 3, 4, 5, 13, 1, 9, 3, 0];

  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <Image fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 56vw" src={photos(8)} alt="Toronto communities" />
        <div className="wrap">
          <div className="eyebrow">{brand().tradingName} · Greater Toronto Area</div>
          <h1>Discover a Neighbourhood That Feels Like Home</h1>
          <p className="lead">
            Explore vibrant communities, unique neighbourhoods, local amenities, and
            exceptional real estate opportunities across Toronto and the Greater Toronto Area.
            Find a location that matches your lifestyle.
          </p>
          <div className="tools">
            <Link href="#all-communities" className="btn">
              Explore Communities
            </Link>
            <Link href="/properties?view=map" className="outline-btn">
              Find Properties Near You
            </Link>
          </div>
        </div>
      </section>

      {/* Community Search */}
      <Band title="Find Your Ideal Community" tag="Search by Location">
        <p>
          Every community in the Greater Toronto Area offers unique characteristics, amenities,
          and lifestyle opportunities. Explore neighbourhoods by location, property availability,
          and local features.
        </p>
        <div className="tools">
          <Link href="/properties" className="outline-btn">
            Search Properties by City
          </Link>
          <Link href="/properties?view=map" className="outline-btn">
            View Interactive Map
          </Link>
        </div>
      </Band>

      {/* Featured Communities */}
      <Band title="Communities on the Map" tag="Brampton & the GTA" id="map">
        <CommunityMap />
      </Band>
      <Band title="Featured Communities" tag="GTA Neighbourhoods" cream id="all-communities">
        <div className="cards">
          {Object.entries(cities).map(([city, description], index) => {
            const cityCount = cityCounts.find((c) => c.city === city)?.count || 0;
            return (
              <Link
                key={city}
                className="tile"
                href={"/communities/" + slug(city)}
              >
                <Image width={760} height={540} sizes="(max-width: 720px) 90vw, 33vw" src={photos(cityImages[index])} alt={city} />
                <div>
                  <h3>{city}</h3>
                  <p className="caption">
                    {cityCount > 0
                      ? `${cityCount} ${cityCount === 1 ? "property" : "properties"} available`
                      : "Explore neighbourhood"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </Band>

      {/* What Makes Each Community Unique */}
      <Band title="What Makes Each Community Unique" tag="Local Insights">
        <p>
          From urban condominiums in downtown Toronto to family-friendly suburban homes in
          Milton, each community offers distinct advantages for different lifestyles.
        </p>
        <ul>
          <li>
            <strong>Urban Communities:</strong> Downtown Toronto, Mississauga City Centre
            - walkable neighbourhoods, transit access, entertainment, and dining.
          </li>
          <li>
            <strong>Suburban Communities:</strong> Brampton, Vaughan, Markham - spacious homes,
            parks, schools, and family-oriented amenities.
          </li>
          <li>
            <strong>Waterfront Communities:</strong> Oakville, Burlington, Pickering - lakeside
            living, trails, marinas, and recreational activities.
          </li>
          <li>
            <strong>Growing Communities:</strong> Milton, Ajax, Whitby - new developments,
            modern amenities, and expanding infrastructure.
          </li>
        </ul>
      </Band>

      {/* Community Comparison */}
      <Band title="Compare Communities" tag="Make Informed Decisions" cream>
        <p>
          When choosing a community, consider factors like commute times, school quality,
          recreational facilities, local amenities, and property values.
        </p>
        <details>
          <summary>Transportation & Transit</summary>
          <p>
            Evaluate GO Transit access, TTC subway lines, Viva bus routes, and highway
            proximity for your daily commute and travel needs.
          </p>
        </details>
        <details>
          <summary>Schools & Education</summary>
          <p>
            Research local elementary schools, high schools, and post-secondary institutions
            in your preferred communities.
          </p>
        </details>
        <details>
          <summary>Parks & Recreation</summary>
          <p>
            Explore nearby parks, trails, community centers, sports facilities, and outdoor
            spaces for active lifestyles.
          </p>
        </details>
        <details>
          <summary>Shopping & Dining</summary>
          <p>
            Discover local shopping centers, grocery stores, restaurants, cafes, and
            entertainment venues in each neighbourhood.
          </p>
        </details>
      </Band>

      {/* Property Alerts */}
      <Band title="Stay Informed" tag="Community Property Alerts">
        <p>
          Receive notifications when new properties become available in your preferred
          communities.
        </p>
        <div className="tools">
          <Link href="/properties" className="btn">
            Create Property Alert
          </Link>
        </div>
      </Band>

      {/* FAQ */}
      <Band title="Frequently Asked Questions" tag="Common Questions" cream>
        <details>
          <summary>Which GTA communities have the best transit access?</summary>
          <p>
            Downtown Toronto, Mississauga City Centre, Vaughan Metropolitan Centre, and
            communities along GO Transit lines offer excellent public transportation options.
          </p>
        </details>
        <details>
          <summary>What are the most family-friendly communities?</summary>
          <p>
            Oakville, Burlington, Markham, Richmond Hill, and Milton are popular for families
            due to schools, parks, and community amenities.
          </p>
        </details>
        <details>
          <summary>Which communities are best for first-time buyers?</summary>
          <p>
            Consider Ajax, Whitby, Pickering, and parts of Brampton and Oshawa for more
            affordable entry points with good growth potential.
          </p>
        </details>
        <details>
          <summary>How do I research school quality in a community?</summary>
          <p>
            Research school ratings through the Fraser Institute, visit schools during open
            houses, and speak with local residents and real estate agents.
          </p>
        </details>
      </Band>

      {/* Final CTA */}
      <Band title="Explore Properties by Community">
        <p>
          Ready to find your ideal neighbourhood? Explore properties in your preferred
          communities across the GTA.
        </p>
        <div className="tools">
          <Link href="/properties" className="btn">
            Browse All Properties
          </Link>
          <Link href="/consultation" className="outline-btn">
            Speak With a Local Agent
          </Link>
        </div>
      </Band>
    </>
  );
}

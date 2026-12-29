import Image from "next/image";
import { brand } from "@/lib/brand";
import { db, visible } from "@/lib/db";
import { ListingMap } from "@/components/listing-map";
import { photos, money } from "@/lib/data";
import { search } from "@/lib/search";
import { Cards, Filters } from "@/components/market";
import { Inquiry } from "@/components/forms";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Homes and Condos for Rent in Brampton & the GTA",
  description: "Find houses, apartments and condos for rent in Brampton and the Greater Toronto Area with SUMAN Homes.",
  alternates: { canonical: "/rent" },
};

const serialize = (x: any) => JSON.parse(JSON.stringify(x));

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

function Step({ num, title, desc }: { num: number; title: string; desc: string }) {
  return (
    <article className="panel step">
      <div className="step-number">{num}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </article>
  );
}

export default async function RentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const { rows, total } = await search({ ...query, purpose: "Rent" }, 12);

  const categories = [
    ["Apartments", "/properties?type=Apartment&purpose=Rent", "2"],
    ["Condominiums", "/properties?type=Condo&purpose=Rent", "13"],
    ["Detached Houses", "/properties?type=Detached&purpose=Rent", "5"],
    ["Townhouses", "/properties?type=Townhouse&purpose=Rent", "10"],
    ["Basement Apartments", "/properties?type=Apartment&basement=1&purpose=Rent", "6"],
    ["Furnished Rentals", "/properties?furnished=1&purpose=Rent", "3"],
    ["Luxury Rentals", "/properties?luxury=1&purpose=Rent", "4"],
    ["Commercial Spaces", "/properties?type=Commercial&purpose=Rent", "1"],
  ];

  const stats = await db.property.aggregate({
    where: { ...visible, purpose: "Rent", demo: false },
    _avg: { price: true },
    _count: true,
  });

  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <Image fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 56vw" src={photos(13)} alt="Rental properties" />
        <div className="wrap">
          <div className="eyebrow">{brand().tradingName} · Brampton &amp; the GTA</div>
          <h1>Find Your Next Place to Call Home</h1>
          <p className="lead">
            Explore rental opportunities across Toronto and surrounding communities. From
            contemporary downtown apartments to spacious suburban houses, discover a rental
            property that complements your lifestyle.
          </p>
          <div className="tools">
            <Link href="/properties?purpose=Rent" className="btn">
              Explore Rental Properties
            </Link>
            <Link href="#list-property" className="outline-btn">
              List Your Rental Property
            </Link>
          </div>
        </div>
      </section>

      {/* Advanced Rental Search */}
      <Band title="Find Your Rental Home" tag="Property Search">
        <Filters q={{ ...query, purpose: "Rent" }} />
        <Cards items={serialize(rows)} />
        {total > rows.length && (
          <div className="tools">
            <Link href="/properties?purpose=Rent" className="btn">
              View All {total} Rentals
            </Link>
          </div>
        )}
      </Band>

      {/* Rental Categories */}
      <Band title="Explore Rental Categories" tag="Property Types" cream>
        <div className="cards">
          {categories.map(([title, url, pic], index) => (
            <Link key={`${title}-${index}`} className="tile" href={url}>
              <Image width={760} height={540} sizes="(max-width: 720px) 90vw, 33vw" src={photos(+pic)} alt={title} />
              <h3>{title} →</h3>
            </Link>
          ))}
        </div>
      </Band>

      {/* Market Stats */}
      {stats._count > 0 && (
        <Band title="Rental Market Overview" tag="Current Availability">
          <div className="panel">
            <p>
              <strong>{stats._count} rental listings</strong> currently available across
              our inventory.
            </p>
            <p>
              Average monthly rent: <strong>{money(Number(stats._avg.price))}</strong>
            </p>
            <p className="caption">
              Rental availability and pricing are subject to change. Contact us for the most
              current information.
            </p>
          </div>
        </Band>
      )}

      {/* How to Rent */}
      <Band title="Rentals on the Map" tag="Map Search" id="map">
        <ListingMap query={{ purpose: "Rent" }} height={460} label="Rental homes map" emptyText="No rentals with a published location yet." />
      </Band>
      <Band title="How to Rent a Property" tag="Rental Process" cream>
        <div className="cards">
          <Step
            num={1}
            title="Search Available Properties"
            desc="Browse our rental listings and use filters to find properties matching your needs."
          />
          <Step
            num={2}
            title="Shortlist Your Preferred Homes"
            desc="Save your favorite properties and compare features, locations, and pricing."
          />
          <Step
            num={3}
            title="Schedule a Viewing"
            desc="Book appointments to visit properties and assess suitability in person."
          />
          <Step
            num={4}
            title="Submit Your Rental Application"
            desc="Complete the application process with required documentation through our secure portal."
          />
          <Step
            num={5}
            title="Review the Lease Agreement"
            desc="Review lease terms, rental amount, responsibilities, and conditions with the landlord."
          />
          <Step
            num={6}
            title="Complete Your Move-In"
            desc="Sign the lease, provide first and last month's rent, and receive your keys."
          />
        </div>
      </Band>

      {/* Tenant Services */}
      <Band title="Tenant Services" tag="We're Here to Help" id="tenant-services">
        <div className="cards">
          <article className="panel">
            <h3>Property Discovery</h3>
            <p>
              Access to curated rental listings across Toronto and the GTA with detailed
              information and high-quality photos.
            </p>
          </article>
          <article className="panel">
            <h3>Viewing Coordination</h3>
            <p>
              Schedule property viewings at your convenience and receive confirmation from
              landlords or property managers.
            </p>
          </article>
          <article className="panel">
            <h3>Application Assistance</h3>
            <p>
              Guidance through the rental application process to ensure you submit complete
              and accurate information.
            </p>
          </article>
          <article className="panel">
            <h3>Rental Alerts</h3>
            <p>
              Receive notifications when new properties matching your criteria become available.
            </p>
          </article>
        </div>
        <Inquiry kind="Tenant" />
      </Band>

      {/* Landlord Services */}
      <Band title="Landlord Services" tag="List Your Property" cream id="landlord-services">
        <p>
          Are you a property owner looking to rent your property? We offer comprehensive
          landlord services to help you find qualified tenants.
        </p>
        <div className="cards">
          <article className="panel">
            <h3>Rental Property Listing</h3>
            <p>
              Professional property listings with high-quality photos and detailed descriptions.
            </p>
          </article>
          <article className="panel">
            <h3>Property Marketing</h3>
            <p>
              Targeted marketing to reach qualified tenants through online platforms and our
              tenant database.
            </p>
          </article>
          <article className="panel">
            <h3>Tenant Inquiry Management</h3>
            <p>
              Handle tenant inquiries, pre-screen applicants, and coordinate viewing requests.
            </p>
          </article>
          <article className="panel">
            <h3>Application Processing</h3>
            <p>
              Review rental applications and conduct lawful tenant screening procedures.
            </p>
          </article>
          <article className="panel">
            <h3>Lease Preparation</h3>
            <p>
              Assistance with preparing compliant lease agreements following Ontario rental
              regulations.
            </p>
          </article>
          <article className="panel">
            <h3>Market Analysis</h3>
            <p>
              Rental rate recommendations based on current market conditions and comparable
              properties.
            </p>
          </article>
        </div>
      </Band>

      {/* List Property Form */}
      <Band title="List Your Rental Property" tag="For Landlords" id="list-property">
        <p>
          Complete the form below to list your rental property. Our team will contact you to
          discuss your listing and marketing strategy.
        </p>
        <Inquiry kind="Landlord" />
      </Band>

      {/* FAQ */}
      <Band title="Frequently Asked Questions" tag="Common Questions" cream>
        <details>
          <summary>What documents do I need to rent a property?</summary>
          <p>
            Typically: government-issued ID, proof of income (pay stubs or employment letter),
            references from previous landlords, and credit check authorization.
          </p>
        </details>
        <details>
          <summary>How much is the rental deposit in Ontario?</summary>
          <p>
            In Ontario, landlords can request first and last month's rent. No additional security
            deposits are permitted under the Residential Tenancies Act.
          </p>
        </details>
        <details>
          <summary>Can a landlord refuse pets?</summary>
          <p>
            In Ontario, "no pets" clauses in leases are not enforceable for residential rentals.
            However, landlords can evict tenants if pets cause damage or disturbance.
          </p>
        </details>
        <details>
          <summary>How much notice is required to end a lease?</summary>
          <p>
            For monthly tenancies, tenants must provide 60 days' notice. Fixed-term leases
            typically convert to month-to-month at the end of the term.
          </p>
        </details>
        <details>
          <summary>Are utilities included in rent?</summary>
          <p>
            Utility inclusion varies by property. Check each listing for details on what utilities
            (heat, water, electricity, internet) are included in the monthly rent.
          </p>
        </details>
        <details>
          <summary>Can I sublet my rental property?</summary>
          <p>
            Tenants can request permission to sublet. Landlords cannot arbitrarily refuse but
            may decline for reasonable grounds per Ontario's Residential Tenancies Act.
          </p>
        </details>
      </Band>

      {/* Final CTA */}
      <Band title="Start Your Rental Search">
        <p>
          Explore available rental properties or contact us to discuss your rental needs.
        </p>
        <div className="tools">
          <Link href="/properties?purpose=Rent" className="btn">
            Browse All Rentals
          </Link>
          <Link href="/consultation" className="outline-btn">
            Speak With an Agent
          </Link>
        </div>
      </Band>
    </>
  );
}

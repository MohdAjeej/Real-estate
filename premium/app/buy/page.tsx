import Image from "next/image";
import { brand } from "@/lib/brand";
import { db, visible } from "@/lib/db";
import { ListingMap } from "@/components/listing-map";
import { cities, slug, photos, money } from "@/lib/data";
import { search } from "@/lib/search";
import { Cards, Filters } from "@/components/market";
import { Calculator, Inquiry } from "@/components/forms";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Homes for Sale in Brampton & the GTA",
  description: "Search homes for sale in Brampton and the Greater Toronto Area, with buying guidance from Suman Karki, Real Estate Broker at RE/MAX Gold Realty Inc., Brokerage.",
  alternates: { canonical: "/buy" },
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

export default async function BuyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const { rows, total } = await search({ ...query, purpose: "Buy" }, 12);

  const categories = [
    ["Detached Homes", "/properties?type=Detached&purpose=Buy", "5"],
    ["Semi-Detached", "/properties?type=Semi-detached&purpose=Buy", "6"],
    ["Condominiums", "/properties?type=Condo&purpose=Buy", "2"],
    ["Townhouses", "/properties?type=Townhouse&purpose=Buy", "10"],
    ["Luxury Homes", "/properties?luxury=1&purpose=Buy", "3"],
    ["Pre-Construction", "/pre-construction", "13"],
    ["Investment Properties", "/properties?purpose=Buy", "4"],
    ["Commercial", "/properties?type=Commercial", "1"],
  ];

  const stats = await db.property.aggregate({
    where: { ...visible, purpose: "Buy", demo: false },
    _avg: { price: true },
    _count: true,
  });

  const openHouses = await search({ open: "1", purpose: "Buy" }, 6);

  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <Image fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 56vw" src={photos(5)} alt="Toronto real estate" />
        <div className="wrap">
          <div className="eyebrow">{brand().tradingName} · Brampton &amp; the GTA</div>
          <h1>Find a Home That Fits Your Future</h1>
          <p className="lead">
            Discover exceptional properties across Toronto and the Greater Toronto Area.
            Whether you are purchasing your first home, upgrading your lifestyle, or
            investing in real estate, explore properties that match your goals and budget.
          </p>
          <div className="tools">
            <Link href="/properties?purpose=Buy" className="btn">
              Explore Homes
            </Link>
            <Link href="/consultation" className="outline-btn">
              Book a Buyer Consultation
            </Link>
          </div>
        </div>
      </section>

      {/* Advanced Property Search */}
      <Band title="Find Your Perfect Home" tag="Property Search">
        <Filters q={{ ...query, purpose: "Buy" }} />
        <Cards items={serialize(rows)} />
        {total > rows.length && (
          <div className="tools">
            <Link href="/properties?purpose=Buy" className="btn">
              View All {total} Homes
            </Link>
          </div>
        )}
      </Band>

      {/* Property Categories */}
      <Band title="Explore Properties by Category" tag="Property Types" cream>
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
        <Band title="Current Market Overview" tag="Market Insights">
          <div className="panel">
            <p>
              <strong>{stats._count} active listings</strong> currently available for
              purchase across our inventory.
            </p>
            <p>
              Average asking price: <strong>{money(Number(stats._avg.price))}</strong>
            </p>
            <p className="caption">
              Inventory figures represent this brokerage only. Pricing is subject to
              change.
            </p>
          </div>
        </Band>
      )}

      {/* Home Buying Journey */}
      <Band title="Your Home Buying Journey" tag="Step by Step" id="buying-journey" cream>
        <div className="cards">
          <Step
            num={1}
            title="Define Your Requirements"
            desc="Identify your must-haves, preferred locations, and lifestyle needs."
          />
          <Step
            num={2}
            title="Understand Your Budget"
            desc="Get mortgage pre-approval and calculate your comfortable price range."
          />
          <Step
            num={3}
            title="Discover Suitable Properties"
            desc="Search our listings and receive personalized property recommendations."
          />
          <Step
            num={4}
            title="Schedule Property Viewings"
            desc="Book appointments to visit your shortlisted homes in person."
          />
          <Step
            num={5}
            title="Make and Negotiate an Offer"
            desc="Submit a competitive offer with professional guidance and negotiation support."
          />
          <Step
            num={6}
            title="Complete Your Purchase"
            desc="Finalize inspections, secure financing, and close your property transaction."
          />
        </div>
      </Band>

      {/* First-Time Home Buyers */}
      <Band title="First-Time Home Buyers" tag="Getting Started" id="first-time-buyers">
        <div className="panel">
          <h3>Purchasing Your First Home</h3>
          <p>
            Buying your first home is an exciting milestone. Understanding the process helps
            you make informed decisions with confidence.
          </p>
          <ul>
            <li>
              <strong>Mortgage Pre-Approval:</strong> Get approved before you start searching
              to know your budget.
            </li>
            <li>
              <strong>Down Payment:</strong> Plan for a minimum 5% down payment in Canada
              (higher for properties over $500,000).
            </li>
            <li>
              <strong>Closing Costs:</strong> Budget 1.5-4% of purchase price for legal fees,
              land transfer tax, and other closing costs.
            </li>
            <li>
              <strong>Property Inspection:</strong> Hire a professional inspector to identify
              any issues before finalizing your purchase.
            </li>
            <li>
              <strong>Working with an Agent:</strong> A buyer's agent represents your
              interests at no cost to you.
            </li>
          </ul>
          <div className="tools">
            <Link href="/approval" className="outline-btn">
              Request Pre-Approval Assistance
            </Link>
          </div>
        </div>
      </Band>

      {/* Open Houses */}
      {openHouses.rows.length > 0 && (
        <Band title="Upcoming Open Houses" tag="Visit in Person" id="open-houses" cream>
          <Cards items={serialize(openHouses.rows)} />
          <div className="tools">
            <Link href="/properties?open=1&purpose=Buy" className="btn">
              View All Open Houses
            </Link>
          </div>
        </Band>
      )}

      {/* Mortgage Calculator */}
      <Band title="Plan Your Budget" tag="Mortgage Calculator" id="mortgage-calculator">
        <Calculator />
      </Band>

      {/* Buyer Consultation */}
      <Band title="Start Your Search" tag="Buyer Consultation" cream>
        <p>
          Share your property requirements and connect with an agent who can help you find
          your ideal home.
        </p>
        <Inquiry kind="Buyer" />
      </Band>

      {/* Communities */}
      <Band title="Search on the Map" tag="Map Search" id="map">
        <ListingMap query={{ purpose: "Buy" }} height={460} label="Homes for sale map" emptyText="No homes for sale with a published location yet." />
      </Band>
      <Band title="Explore Communities" tag="Neighbourhoods">
        <div className="cards">
          {Object.keys(cities)
            .slice(0, 6)
            .map((city, i) => (
              <Link
                key={city}
                className="tile"
                href={"/communities/" + slug(city)}
              >
                <Image width={760} height={540} sizes="(max-width: 720px) 90vw, 33vw" src={photos([8, 12, 7, 6, 2, 10][i])} alt={city} />
                <h3>{city} →</h3>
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
      <Band title="Frequently Asked Questions" tag="Common Questions" cream>
        <details>
          <summary>How do I schedule a property viewing?</summary>
          <p>
            Click on any property listing and use the "Request a Viewing" button. An agent
            will contact you to confirm your appointment.
          </p>
        </details>
        <details>
          <summary>What is the buying process timeline?</summary>
          <p>
            The timeline varies, but typically takes 30-90 days from offer acceptance to
            closing, depending on financing and conditions.
          </p>
        </details>
        <details>
          <summary>Do I need a real estate lawyer?</summary>
          <p>
            Yes, in Canada you need a real estate lawyer to handle the legal aspects of your
            property purchase and title transfer.
          </p>
        </details>
        <details>
          <summary>Can I make an offer below asking price?</summary>
          <p>
            Yes, your agent can help you determine a competitive offer based on comparable
            sales and market conditions.
          </p>
        </details>
      </Band>

      {/* Final CTA */}
      <Band title="Ready to Find Your Home?">
        <p>
          Start exploring properties or speak with an agent to begin your home buying
          journey today.
        </p>
        <div className="tools">
          <Link href="/properties?purpose=Buy" className="btn">
            Browse All Homes
          </Link>
          <Link href="/consultation" className="outline-btn">
            Book a Consultation
          </Link>
        </div>
      </Band>
    </>
  );
}

import Image from "next/image";
import { db, site } from "@/lib/db";
import { OfficeMap } from "@/components/listing-map";
import { brand as brandInfo } from "@/lib/brand";
import { BrokerCard, BrokerageBlock, MeetBroker } from "@/components/broker";
import { photos } from "@/lib/data";
import { Inquiry } from "@/components/forms";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Suman Karki, Real Estate Broker in Brampton",
  description:
    "Meet Suman Karki, a Brampton real estate broker with 15 years of experience and RE/MAX Gold Realty Inc., Brokerage. Buying, selling and home valuation support.",
  alternates: { canonical: "/about" },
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

function ValueCard({ title, desc }: { title: string; desc: string }) {
  return (
    <article className="panel">
      <h3>{title}</h3>
      <p>{desc}</p>
    </article>
  );
}

export default async function AboutPage() {
  const b = brandInfo();
  const agents = await db.user.findMany({
    where: { site, role: "Agent", active: true },
    select: { name: true, profile: true, email: true },
  });

  const testimonials = await db.content.findMany({
    where: { site, kind: "Testimonial", published: true },
    take: 3,
    select: { title: true, body: true },
  });

  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <Image fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 56vw" src={photos(4)} alt="" />
        <div className="wrap">
          <div className="eyebrow">About {b.tradingName}</div>
          <h1>Real estate guidance from {b.broker}</h1>
          <p className="lead">
            {b.years} years of real estate experience, based in Brampton with {b.advertisedName}.
          </p>
          <div className="tools">
            <Link href="/consultation" className="btn">
              Book a Consultation
            </Link>
            <Link href="#contact" className="outline-btn">
              Contact {b.broker}
            </Link>
          </div>
        </div>
      </section>

      <MeetBroker />

      {/* What Suman helps with */}
      <Band title="How Suman Can Help" tag="Professional services" cream id="profile">
        <div className="cards">
          <ValueCard
            title="Buying a home"
            desc="Compare homes and neighbourhoods, arrange viewings and get guidance through the offer and closing."
          />
          <ValueCard
            title="Selling a home"
            desc="Prepare, promote and sell with a plan that covers staging, photography, targeted marketing and negotiation."
          />
          <ValueCard
            title="Home valuation and marketing"
            desc="Get a no-obligation valuation based on comparable properties, with marketing suited to your home."
          />
        </div>
        <p className="lead">
          Personalized support means one point of contact, clear answers and advice that fits your goals. {b.promise}
        </p>
      </Band>

      {/* Brokerage */}
      <Band title="RE/MAX Gold" tag="Brokerage affiliation" id="brokerage">
        <BrokerageBlock />
      </Band>

      {/* Services */}
      <Band title="What We Offer" tag="Our Services" cream id="services">
        <div className="cards">
          <article className="panel">
            <h3>Residential Property Buying</h3>
            <p>
              Comprehensive property search, personalized recommendations, viewing coordination,
              and professional guidance throughout your purchase journey.
            </p>
            <Link href="/buy">Explore Buying Services →</Link>
          </article>
          <article className="panel">
            <h3>Property Selling</h3>
            <p>
              Home valuations, pricing advice, property marketing and negotiation support for
              selling your property.
            </p>
            <Link href="/sell">Explore Selling Services →</Link>
          </article>
          <article className="panel">
            <h3>Rental Services</h3>
            <p>
              Tenant and landlord services including rental property search, listing management,
              and application coordination.
            </p>
            <Link href="/rent">Explore Rental Services →</Link>
          </article>
          <article className="panel">
            <h3>Investment Opportunities</h3>
            <p>
              Guidance on investment properties, rental yield analysis, and long-term real
              estate portfolio building.
            </p>
            <Link href="/invest">Explore Investment Options →</Link>
          </article>
          <article className="panel">
            <h3>Pre-Construction Properties</h3>
            <p>
              Access to new development projects, builder information, floor plans, and registration information.
            </p>
            <Link href="/pre-construction">View Pre-Construction →</Link>
          </article>
          <article className="panel">
            <h3>Home Valuation</h3>
            <p>
              Free property evaluations based on comparable sales and current market conditions
              in your neighbourhood.
            </p>
            <Link href="/valuation">Request Valuation →</Link>
          </article>
          <article className="panel">
            <h3>Community Exploration</h3>
            <p>
              Detailed neighbourhood guides, local amenities, transit information, and community
              insights across the GTA.
            </p>
            <Link href="/communities">Explore Communities →</Link>
          </article>
          <article className="panel">
            <h3>Real Estate Consultation</h3>
            <p>
              One-on-one consultations with Suman to discuss your property goals
              and create a personalized strategy.
            </p>
            <Link href="/consultation">Book Consultation →</Link>
          </article>
        </div>
      </Band>

      {/* Technology */}
      <Band title="Our Technology" tag="Innovation" id="technology">
        <p>
          We leverage modern technology to enhance the real estate experience and provide
          valuable tools for property discovery and decision-making.
        </p>
        <div className="cards">
          <ValueCard
            title="Intelligent Property Search"
            desc="Advanced filtering, sorting, and search capabilities to quickly find properties matching your specific criteria."
          />
          <ValueCard
            title="AI-Powered Assistance"
            desc="Real estate chatbot that understands natural language queries and provides instant property recommendations."
          />
          <ValueCard
            title="Digital Property Alerts"
            desc="Automated notifications when new properties matching your preferences become available."
          />
          <ValueCard
            title="Secure Customer Portal"
            desc="Private dashboard for managing saved properties, search preferences, appointments, and documents."
          />
          <ValueCard
            title="Smart Property Comparison"
            desc="Side-by-side comparison tools to evaluate multiple properties and make informed decisions."
          />
          <ValueCard
            title="Market Insights"
            desc="Real-time market data, pricing trends, and neighbourhood statistics based on actual listings."
          />
        </div>
      </Band>

      {/* Team */}
      {agents.length > 0 && (
        <Band title="Meet Our Team" tag="Real Estate Professionals" cream id="team">
          <p>
            Meet the real estate professionals who work with {b.tradingName}.
          </p>
          <div className="cards">
            {agents.map((agent) => (
              <article className="panel" key={agent.email}>
                <h3>{agent.name}</h3>
                <p>{String((agent.profile as any)?.bio || "")}</p>
                <p className="caption">
                  {String((agent.profile as any)?.specialization || "Real Estate Agent")}
                </p>
                <Link href="/consultation">Request consultation →</Link>
              </article>
            ))}
          </div>
        </Band>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <Band title="What Customers Say" tag="Testimonials" cream id="testimonials">
          {testimonials.map((t, i) => (
            <blockquote key={i}>
              {t.body} — <cite>{t.title}</cite>
            </blockquote>
          ))}
        </Band>
      )}

      {/* Contact */}
      <Band title="Contact Suman Karki" tag="Get in touch" id="contact">
        <div className="duo form-duo">
          <Inquiry kind="Consultation" />
          <BrokerCard />
        </div>
      </Band>
      <Band title="Visit Our Office" tag="Location" cream id="office">
        <OfficeMap lat={b.lat} lng={b.lng} name={b.advertisedName} address={b.address} />
      </Band>

      {/* FAQ */}
      <Band title="Frequently Asked Questions" tag="Common Questions">
        <details>
          <summary>Which locations does your platform cover?</summary>
          <p>
            We focus on Brampton and also cover Toronto and the Greater Toronto Area, including Mississauga,
            Vaughan, Markham, Richmond Hill, Oakville, Burlington, Milton, and other GTA
            communities.
          </p>
        </details>
        <details>
          <summary>How can I schedule a property viewing?</summary>
          <p>
            Click on any property listing and use the "Request a Viewing" button. An agent will
            contact you to confirm your appointment based on availability.
          </p>
        </details>
        <details>
          <summary>How can I list my property?</summary>
          <p>
            Use our property valuation request or seller consultation form, or contact our team
            directly to discuss listing your property.
          </p>
        </details>
        <details>
          <summary>Can I request a home valuation?</summary>
          <p>
            Yes, visit our <Link href="/valuation">home valuation page</Link> to submit your
            property details and receive a comprehensive market analysis.
          </p>
        </details>
        <details>
          <summary>How can I receive property alerts?</summary>
          <p>
            Create a free account, perform a property search with your preferred criteria, and
            subscribe to alerts to receive notifications of new matching listings.
          </p>
        </details>
        <details>
          <summary>How can I speak with an agent?</summary>
          <p>
            Use our <Link href="/consultation">consultation booking form</Link> or contact
            information above to connect with a real estate professional.
          </p>
        </details>
      </Band>
    </>
  );
}

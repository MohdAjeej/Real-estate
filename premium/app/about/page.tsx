import { db, site } from "@/lib/db";
import { OfficeMap } from "@/components/listing-map";
import { brand as brandInfo } from "@/lib/brand";
import { photos } from "@/lib/data";
import { Inquiry } from "@/components/forms";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Harbour | Your Real Estate Technology Partner",
  description:
    "Learn about Harbour - a modern real estate platform combining market insights, innovative technology, and personalized services for Toronto and GTA property discovery.",
  alternates: { canonical: "/about" },
};

function Band({
  title,
  children,
  tag = "Harbour",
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
        <div className="eyebrow">{tag}</div>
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
  const brand = await db.brokerage.findUnique({
    where: { key: site },
    select: { name: true },
  });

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
        <img src={photos(4)} alt="About Harbour" />
        <div className="wrap">
          <div className="eyebrow">Harbour · About Us</div>
          <h1>Real Estate Built Around People</h1>
          <p className="lead">
            We believe every real estate journey deserves personalized attention, informed
            decisions, transparent communication, and meaningful support. Our approach combines
            local market knowledge with modern technology to simplify buying, selling, and
            renting properties.
          </p>
          <div className="tools">
            <Link href="#team" className="btn">
              Meet Our Team
            </Link>
            <Link href="#contact" className="outline-btn">
              Get in Touch
            </Link>
          </div>
        </div>
      </section>

      {/* Who We Are */}
      <Band title="Who We Are" tag="Our Story">
        <p>
          We are a modern real estate platform designed to connect people with property
          opportunities that align with their needs and aspirations. By combining market
          insights, innovative technology, and personalized real estate services, our platform
          is designed to make property discovery and decision-making more convenient and
          transparent.
        </p>
        <p>
          Serving Toronto and the Greater Toronto Area, we provide access to residential and
          rental properties while offering tools and resources that help customers explore
          communities, understand market conditions, and make informed real estate decisions.
        </p>
      </Band>

      {/* Mission & Vision */}
      <Band title="Our Mission" tag="Purpose & Vision" cream id="mission-vision">
        <div className="panel">
          <h3>Mission</h3>
          <p>
            To simplify the real estate journey by providing accessible property information,
            intelligent search tools, transparent communication, and personalized assistance.
          </p>
        </div>
        <div className="panel">
          <h3>Vision</h3>
          <p>
            To create a trusted, technology-driven real estate experience that helps people
            discover properties, explore communities, and make informed real estate decisions.
          </p>
        </div>
      </Band>

      {/* Core Values */}
      <Band title="Our Core Values" tag="What Drives Us">
        <div className="cards">
          <ValueCard
            title="Integrity and Transparency"
            desc="Honest communication, accurate information, and transparent processes throughout every real estate transaction."
          />
          <ValueCard
            title="Customer-First Approach"
            desc="Every decision and feature is designed around customer needs, preferences, and real estate goals."
          />
          <ValueCard
            title="Innovation and Technology"
            desc="Leveraging modern tools and intelligent systems to enhance property discovery and simplify complex processes."
          />
          <ValueCard
            title="Professional Excellence"
            desc="Commitment to professional standards, continuous learning, and delivering exceptional service quality."
          />
          <ValueCard
            title="Local Market Understanding"
            desc="Deep knowledge of Toronto and GTA communities, pricing trends, and neighbourhood characteristics."
          />
          <ValueCard
            title="Long-Term Relationships"
            desc="Building lasting connections with customers beyond individual transactions through ongoing support and guidance."
          />
        </div>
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
              Professional home valuations, strategic pricing, property marketing, and expert
              negotiation support for selling your property.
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
              Access to new development projects, builder information, floor plans, and priority
              registration opportunities.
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
              One-on-one consultations with experienced agents to discuss your property goals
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
            Our team of experienced real estate professionals is dedicated to helping you
            achieve your property goals with personalized guidance and local market expertise.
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

      {/* Why Choose Us */}
      <Band title="Why Choose Harbour" tag="Our Strengths">
        <div className="cards">
          <ValueCard
            title="Personalized Property Discovery"
            desc="Tailored property recommendations based on your specific needs, budget, and lifestyle preferences."
          />
          <ValueCard
            title="Convenient Digital Tools"
            desc="User-friendly platform with advanced search, saved preferences, and instant property alerts."
          />
          <ValueCard
            title="Transparent Information"
            desc="Clear property details, market data, and pricing information to support informed decisions."
          />
          <ValueCard
            title="Dedicated Assistance"
            desc="Professional support from initial inquiry through closing, with responsive communication."
          />
          <ValueCard
            title="Comprehensive Coverage"
            desc="Extensive property listings across Toronto and all major GTA communities."
          />
          <ValueCard
            title="Local Market Knowledge"
            desc="Deep understanding of neighbourhood characteristics, pricing trends, and community features."
          />
        </div>
      </Band>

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
      <Band title="Visit Our Office" tag="Location" cream id="office">
        {(() => {
          const b = brandInfo();
          return <OfficeMap lat={b.lat} lng={b.lng} name={b.advertisedName || b.tradingName} address={b.address} />;
        })()}
      </Band>
      <Band title="Contact Us" tag="Get in Touch" id="contact">
        <div className="panel">
          <h3>{brand?.name || "Harbour"}</h3>
          <p>
            Have questions about buying, selling, or renting a property? Our team is here to
            help.
          </p>
          <div className="tools">
            <Link href="/consultation" className="btn">
              Book a Consultation
            </Link>
            <Link href="/properties" className="outline-btn">
              Browse Properties
            </Link>
          </div>
        </div>
        <Inquiry kind="Consultation" />
      </Band>

      {/* FAQ */}
      <Band title="Frequently Asked Questions" tag="Common Questions" cream>
        <details>
          <summary>Which locations does your platform cover?</summary>
          <p>
            We serve Toronto and the Greater Toronto Area including Mississauga, Brampton,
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

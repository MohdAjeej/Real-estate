import Image from "next/image";
import { brand, tel } from "@/lib/brand";
import { BrokerCard } from "@/components/broker";
import { db, visible } from "@/lib/db";
import { ListingMap } from "@/components/listing-map";
import { photos, money } from "@/lib/data";
import { Inquiry } from "@/components/forms";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sell Your Home in Brampton | Home Staging & Free Valuation",
  description:
    "Sell your home in Brampton with Suman Karki, RE/MAX Gold Realty Inc., Brokerage. Free home valuation, home staging, virtual tours and targeted marketing.",
  alternates: { canonical: "/sell" },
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

function Step({ num, title, desc }: { num: number; title: string; desc: string }) {
  return (
    <article className="panel step">
      <div className="step-number">{num}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </article>
  );
}

export default async function SellPage() {
  const sold = await db.property.findMany({
    where: {
      ...visible,
      status: "Sold",
      demo: false,
    },
    take: 6,
    orderBy: { updated: "desc" },
    select: {
      slug: true,
      title: true,
      address: true,
      city: true,
      price: true,
      photos: true,
      beds: true,
      baths: true,
      type: true,
    },
  });

  const stats = await db.property.aggregate({
    where: { ...visible, status: "Sold", demo: false },
    _count: true,
  });

  const b = brand();
  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <Image fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 56vw" src={photos(3)} alt="Detached home prepared for sale" />
        <div className="wrap">
          <div className="eyebrow">{b.tagline}</div>
          <h1>Sell Your Home with Confidence</h1>
          <p className="lead">
            Prepare your property, reach qualified buyers and receive professional support
            throughout your home-selling journey.
          </p>
          <div className="tools">
            <Link href="/valuation" className="btn">
              Get a Free Home Valuation
            </Link>
            <a href={tel(b.mobile)} className="outline-btn">
              Speak with Suman
            </a>
          </div>
        </div>
      </section>

      {/* Selling strategy */}
      <Band title="Our Selling Strategy" tag="Step by step" id="selling-guide">
        <div className="cards steps">
          <Step num={1} title="Property Consultation" desc="Discuss your goals, timeline and property details with Suman." />
          <Step num={2} title="Free Home Valuation" desc="Review an estimated market value based on comparable properties, location and features." />
          <Step num={3} title="Property Preparation and Home Staging" desc="Plan repairs, decluttering and staging so your home is ready to be seen." />
          <Step num={4} title="Professional Photography and Virtual Tours" desc="Present your home with photography and online viewing experiences." />
          <Step num={5} title="Precision-Targeted Property Marketing" desc="Promote the listing to relevant prospective buyers across digital channels." />
          <Step num={6} title="Live Monitoring of Buyer Enquiries" desc="Track enquiries as they arrive so interested buyers get a prompt reply." />
          <Step num={7} title="Property Showings and Offer Negotiation" desc="Coordinate viewings, review each offer and negotiate terms with you." />
          <Step num={8} title="Closing Support" desc="Stay supported through conditions, paperwork and the handover to your buyer." />
        </div>
      </Band>

      {/* Valuation */}
      <Band title="How Much Is Your Home Worth?" tag="Free home valuation" id="home-evaluation" cream>
        <p>
          Request a complimentary, no-obligation home valuation and discover your property&apos;s
          estimated market value.
        </p>
        <div className="duo form-duo">
          <Inquiry kind="Seller" />
          <BrokerCard />
        </div>
      </Band>

      {/* Nearby competition */}
      <Band title="What's on the Market Near You" tag="Local Competition" id="map">
        <p>
          Active listings currently for sale nearby. Sold prices are shared during your private evaluation, using only sales we are authorized to disclose.
        </p>
        <ListingMap query={{ purpose: "Buy", status: "Active" }} height={420} label="Active listings map" />
      </Band>

      {/* Selling services */}
      <Band title="Support for Every Stage of Your Sale" tag="Selling services" cream id="marketing-strategy">
        <div className="feature-list">
          <section id="enquiry-monitoring">
            <h3>Live monitoring of property enquiries</h3>
            <p>
              Enquiries sent through this website are recorded with their date and details, so each one can be
              followed up. You receive updates on buyer interest and viewing feedback.
            </p>
          </section>
          <section id="storage-pod">
            <h3>Portable storage container (POD) assistance</h3>
            <p>
              Need space while you declutter? Get help arranging a portable storage container for furniture and
              belongings. Availability, costs and municipal rules are confirmed with you first.
            </p>
          </section>
          <section id="digital-marketing">
            <h3>Digital and social media marketing</h3>
            <p>
              Your listing is promoted through online advertising, social media and authorized MLS® distribution
              where applicable, with campaigns aimed at relevant prospective buyers.
            </p>
          </section>
          <section id="virtual-tours">
            <h3>Professional virtual property tours</h3>
            <p>
              Virtual tours let buyers explore the layout online before they book a viewing, alongside
              photography and video.
            </p>
          </section>
          <section id="home-staging">
            <h3>Home staging</h3>
            <p>
              Practical advice on furniture, lighting, décor and curb appeal helps present your property
              attractively in photos and at showings.
            </p>
          </section>
          <section id="negotiation">
            <h3>Showings and negotiation</h3>
            <p>
              Viewings and open houses are coordinated around your schedule. Each offer is reviewed with you,
              including price, deposit, conditions and closing date.
            </p>
          </section>
        </div>
        <small className="block mt-6">
          Services and any conditions are confirmed in your listing agreement. Results vary by property and market;
          selling time and price are not guaranteed.
        </small>
      </Band>

      {/* Market Analysis */}
      <Band title="Current Market Analysis" tag="Market insights" id="market-analysis">
        <div className="panel">
          <p>
            Understanding your local real estate market helps you make informed pricing and
            timing decisions. A Comparative Market Analysis (CMA) includes:
          </p>
          <ul>
            <li>Recent comparable property sales in your neighbourhood</li>
            <li>Currently active competing listings</li>
            <li>Local market trends and pricing patterns</li>
            <li>Days on market and sale price to list price ratios</li>
            <li>Seasonal market conditions and buyer activity</li>
          </ul>
          <div className="tools">
            <Link href="/valuation" className="btn">
              Request Your Property Analysis
            </Link>
          </div>
        </div>
      </Band>

      {/* Seller Resources */}
      <Band title="Seller Resources" tag="Helpful Guides" cream>
        <details>
          <summary>How to Prepare Your Home for Sale</summary>
          <p>
            Declutter, deep clean, make minor repairs, neutralize decor, enhance curb appeal,
            and consider professional staging.
          </p>
        </details>
        <details>
          <summary>Choosing the Right Listing Price</summary>
          <p>
            Pricing too high can lead to extended market time, while pricing strategically
            based on comparable sales helps your listing compare well with similar homes.
          </p>
        </details>
        <details>
          <summary>Understanding Selling Costs</summary>
          <p>
            Budget for real estate commission, legal fees, mortgage discharge costs, potential
            staging expenses, and any outstanding property tax or utility adjustments.
          </p>
        </details>
        <details>
          <summary>Reviewing Buyer Offers</summary>
          <p>
            Consider not only the offer price but also deposit amount, conditions, closing
            date flexibility, and buyer qualification when evaluating offers.
          </p>
        </details>
        <details>
          <summary>Timing Your Sale</summary>
          <p>
            Spring and fall typically see higher buyer activity, but the best timing depends
            on your personal circumstances and local market conditions.
          </p>
        </details>
      </Band>

      {/* Recently Sold */}
      {sold.length > 0 && (
        <Band title="Recently Sold Properties" tag="Completed sales">
          <p>
            Completed sales in our records. Prices are shown only where disclosure is authorized.
          </p>
          <div className="cards">
            {sold.map((p) => (
              <article key={p.slug} className="panel">
                <img src={p.photos[0]} alt={p.title} />
                <h3>{p.title}</h3>
                <p>
                  {p.address}, {p.city}
                </p>
                <p>
                  <strong>Sold: {money(Number(p.price))}</strong>
                </p>
                <p>
                  {p.beds} beds · {p.baths} baths · {p.type}
                </p>
              </article>
            ))}
          </div>
          {stats._count > sold.length && (
            <p className="caption">
              {stats._count - sold.length} more properties sold (details available upon
              request)
            </p>
          )}
        </Band>
      )}

      {/* Seller Consultation */}
      <Band title="Start Your Selling Journey" tag="Seller Consultation" cream>
        <p>
          Talk with Suman about your property, your timeline and a selling plan that suits you.
        </p>
        <div className="tools">
          <Link href="/consultation" className="btn">
            Book a Seller Consultation
          </Link>
          <Link href="/valuation" className="outline-btn">
            Get Free Home Valuation
          </Link>
        </div>
      </Band>

      {/* FAQ */}
      <Band title="Frequently Asked Questions" tag="Common Questions">
        <details>
          <summary>How much does it cost to sell my home?</summary>
          <p>
            Typical costs include real estate commission (negotiable), legal fees ($1,000-$2,000),
            and any mortgage discharge fees. Your agent will provide a detailed cost breakdown.
          </p>
        </details>
        <details>
          <summary>How long does it take to sell a property?</summary>
          <p>
            Time on market varies by location, price, condition, and market conditions. Your
            agent will provide expected timelines based on comparable sales.
          </p>
        </details>
        <details>
          <summary>Should I make repairs before selling?</summary>
          <p>
            It depends on the property. Minor repairs and cosmetic improvements can help presentation, while major
            renovations may not recover their cost. Ask for advice before you spend.
          </p>
        </details>
        <details>
          <summary>Can I sell my home while still living in it?</summary>
          <p>
            Yes, most sellers remain in their homes during the sale process. Your agent will
            coordinate showings to minimize disruption to your daily routine.
          </p>
        </details>
      </Band>
    </>
  );
}

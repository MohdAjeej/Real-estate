import { db, visible } from "@/lib/db";
import { ListingMap } from "@/components/listing-map";
import { photos, money } from "@/lib/data";
import { Inquiry } from "@/components/forms";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sell Your Home in Toronto & GTA | Free Property Valuation",
  description:
    "Sell your property with confidence. Get a free home evaluation, professional marketing, and expert guidance throughout your selling journey in Toronto and the GTA.",
  alternates: { canonical: "/sell" },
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

function Step({ num, title, desc }: { num: number; title: string; desc: string }) {
  return (
    <article className="panel">
      <div className="step-number">{num}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </article>
  );
}

function ServiceCard({ title, desc }: { title: string; desc: string }) {
  return (
    <article className="panel">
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

  return (
    <>
      {/* Hero Section */}
      <section className="cover">
        <img src={photos(3)} alt="Sell your property" />
        <div className="wrap">
          <div className="eyebrow">Harbour · Toronto & GTA</div>
          <h1>Your Property Deserves the Right Strategy</h1>
          <p className="lead">
            Make your next move with confidence. Discover a personalized approach to selling
            your property through strategic pricing, professional presentation, targeted
            marketing, and dedicated guidance.
          </p>
          <div className="tools">
            <Link href="/valuation" className="btn">
              Get My Home Evaluation
            </Link>
            <Link href="/consultation" className="outline-btn">
              Speak With a Real Estate Agent
            </Link>
          </div>
        </div>
      </section>

      {/* Free Home Evaluation */}
      <Band title="Free Home Evaluation" tag="Know Your Home's Worth" id="home-evaluation">
        <p>
          Discover what your property could sell for in today's market. Submit your property
          details for a comprehensive valuation based on recent comparable sales and current
          market conditions.
        </p>
        <Inquiry kind="Seller" />
      </Band>

      {/* Why Sell With Us */}
      <Band title="What's on the Market Near You" tag="Local Competition" id="map">
        <p>
          Active listings currently for sale nearby. Sold prices are shared during your private evaluation, using only sales we are authorized to disclose.
        </p>
        <ListingMap query={{ purpose: "Buy", status: "Active" }} height={420} label="Active listings map" />
      </Band>
      <Band title="Why Sell With Us" tag="Our Approach" cream>
        <div className="cards">
          <ServiceCard
            title="Strategic Pricing"
            desc="Data-driven pricing recommendations based on comparable sales, market trends, and property characteristics to position your home competitively."
          />
          <ServiceCard
            title="Personalized Service"
            desc="Dedicated support throughout your selling journey with clear communication and expert guidance at every step."
          />
          <ServiceCard
            title="Professional Marketing"
            desc="Comprehensive marketing strategy including professional photography, digital advertising, and targeted buyer outreach."
          />
          <ServiceCard
            title="Negotiation Support"
            desc="Expert negotiation to secure the best possible price and terms for your property sale."
          />
          <ServiceCard
            title="Market Research"
            desc="In-depth local market analysis and insights to inform your pricing and timing decisions."
          />
          <ServiceCard
            title="Transparent Communication"
            desc="Regular updates on showings, feedback, market activity, and all aspects of your sale process."
          />
        </div>
      </Band>

      {/* Marketing Strategy */}
      <Band title="Our Property Marketing Strategy" tag="Maximum Exposure" id="marketing-strategy">
        <div className="cards">
          <ServiceCard
            title="Professional Photography"
            desc="High-quality property images that showcase your home's best features and attract qualified buyers."
          />
          <ServiceCard
            title="Cinematic Property Videos"
            desc="Professional video tours that bring your property to life and reach buyers online."
          />
          <ServiceCard
            title="Virtual Property Tours"
            desc="Interactive 360-degree tours allowing buyers to explore your home remotely."
          />
          <ServiceCard
            title="Home Staging Guidance"
            desc="Expert advice on preparing and presenting your property to maximize buyer appeal."
          />
          <ServiceCard
            title="Social Media Marketing"
            desc="Targeted campaigns on Facebook, Instagram, and other platforms to reach active buyers."
          />
          <ServiceCard
            title="Digital Advertising"
            desc="Strategic online advertising to maximize property visibility across real estate platforms."
          />
          <ServiceCard
            title="MLS Listing Distribution"
            desc="Wide distribution through authorized Multiple Listing Service networks where applicable."
          />
          <ServiceCard
            title="Email Marketing"
            desc="Direct outreach to our database of qualified buyers and real estate professionals."
          />
          <ServiceCard
            title="Open House Promotion"
            desc="Coordinated open house events with professional marketing and buyer follow-up."
          />
          <ServiceCard
            title="Buyer Database Matching"
            desc="Connection with pre-qualified buyers actively searching for properties like yours."
          />
        </div>
      </Band>

      {/* Selling Journey */}
      <Band title="Your Home Selling Journey" tag="Step by Step" cream id="selling-guide">
        <div className="cards">
          <Step
            num={1}
            title="Initial Consultation"
            desc="Meet with an agent to discuss your goals, timeline, and property details."
          />
          <Step
            num={2}
            title="Property Evaluation"
            desc="Receive a comprehensive market analysis and pricing recommendation."
          />
          <Step
            num={3}
            title="Pricing Strategy"
            desc="Set a competitive listing price based on market data and your objectives."
          />
          <Step
            num={4}
            title="Property Preparation"
            desc="Prepare your home for showings with staging guidance and any recommended improvements."
          />
          <Step
            num={5}
            title="Marketing and Listing"
            desc="Launch a comprehensive marketing campaign across multiple channels."
          />
          <Step
            num={6}
            title="Showings and Buyer Inquiries"
            desc="Coordinate property viewings and collect feedback from prospective buyers."
          />
          <Step
            num={7}
            title="Offer Negotiation"
            desc="Review offers, negotiate terms, and accept the best proposal for your situation."
          />
          <Step
            num={8}
            title="Closing the Sale"
            desc="Complete inspections, finalize paperwork, and transfer ownership to the buyer."
          />
        </div>
      </Band>

      {/* Market Analysis */}
      <Band title="Comparative Market Analysis" tag="Market Insights" id="market-analysis">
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
            and consider professional staging to maximize buyer appeal.
          </p>
        </details>
        <details>
          <summary>Choosing the Right Listing Price</summary>
          <p>
            Pricing too high can lead to extended market time, while pricing strategically
            based on comparable sales attracts serious buyers and competitive offers.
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
        <Band title="Recently Sold Properties" tag="Our Success Stories">
          <p>
            Recent properties we've successfully sold. Pricing and sale details are for
            authorized completed transactions only.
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
          Connect with an experienced agent to discuss your property, receive a market
          evaluation, and create a customized selling strategy.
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
            Minor repairs and cosmetic improvements often provide good returns, while major
            renovations may not. Your agent will advise on cost-effective improvements.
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

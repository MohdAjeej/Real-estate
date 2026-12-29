import { db, site, visible, published } from "@/lib/db";
import { current } from "@/auth";
import { cities, slug, photos, money, sections } from "@/lib/data";
import { search } from "@/lib/search";
import {
  Cards,
  Save,
  Share,
  Gallery,
  Filters,
} from "@/components/market";
import { Hero } from "@/components/site";
import { BrokerCard, FreeServices, Portrait, ContactList } from "@/components/broker";
import Image from "next/image";
import { brand } from "@/lib/brand";
import { HomeFilm } from "@/components/home-film";
import { HomeBrochure } from "@/components/home-brochure";
import { ListingMap, OfficeMap, PropertyLocationMap } from "@/components/listing-map";
import { Calculator, Inquiry, Newsletter } from "@/components/forms";
import { account, google } from "@/app/actions";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Bath, BedDouble, CarFront, Maximize } from "lucide-react";
import type { ReactNode } from "react";
type Query = Record<string, string>;
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Query>;
};
const serialize = (x: any) => JSON.parse(JSON.stringify(x));
const titles: Query = {
  buy: "Buy a home",
  sell: "Sell your home",
  valuation: "Home valuation",
  rent: "Rent a home",
  landlord: "List a rental",
  invest: "Invest in property",
  approval: "Mortgage pre-approval",
  properties: "Find a property",
  luxury: "Luxury homes",
  "pre-construction": "Pre-construction",
  "open-houses": "Open houses",
  communities: "Explore communities",
  insights: "Market insights",
  calculator: "Mortgage & investment",
  agents: "Our agents",
  about: "About Suman Karki",
  blog: "The journal",
  contact: "Contact us",
  consultation: "Book a consultation",
  privacy: "Privacy",
  terms: "Terms of use",
  login: "Sign in",
};
/** Page-specific search titles and descriptions; other pages use their heading. */
const seo: Record<string, [string, string]> = {
  valuation: ["Free Home Valuation Brampton", "Request a complimentary, no-obligation home valuation in Brampton from Suman Karki, Real Estate Broker with RE/MAX Gold Realty Inc., Brokerage."],
  contact: ["Contact Suman Karki, Real Estate Broker in Brampton", "Call, email or visit Suman Karki at RE/MAX Gold Realty Inc., Brokerage, 2720 North Park Dr., Unit #20, Brampton."],
  consultation: ["Book a Consultation with a Brampton Real Estate Broker", "Book a consultation with Suman Karki to discuss buying, selling or renting property in Brampton."],
  properties: ["Homes for Sale in Brampton and the GTA", "Search homes for sale and rent in Brampton and across the Greater Toronto Area with SUMAN Homes."],
  luxury: ["Luxury Homes in Brampton and the GTA", "Browse luxury homes in Brampton and the Greater Toronto Area with SUMAN Homes."],
  insights: ["Brampton Real Estate Market Insights", "Read about the Brampton real estate market and view figures from our own active inventory."],
};
export async function generateMetadata({ params }: Props) {
  const path = (await params).path || [],
    [key, id] = path;
  const prop =
    key === "property" && id
      ? await db.property.findFirst({ where: { ...published, slug: id } })
      : null;
  const title = prop?.title || (id ? id.replaceAll("-", " ") : titles[key]);
  return {
    title: prop || id ? title : key ? seo[key]?.[0] || title : { absolute: "Suman Karki, Real Estate Broker in Brampton | SUMAN Homes" },
    ...(!id && seo[key] ? { description: seo[key][1] } : {}),
    ...(prop?.demo || key === "login" ? { robots: { index: false } } : {}),
    alternates: { canonical: "/" + path.join("/") },
    ...(prop
      ? {
          description: prop.description.slice(0, 155),
          openGraph: { images: prop.photos },
        }
      : {}),
  };
}
function Band({
  title,
  children,
  tag,
  link,
  cream = false,
}: {
  title: string;
  children: ReactNode;
  tag?: string;
  link?: string;
  cream?: boolean;
}) {
  return (
    <section className={"band " + (cream ? "cream" : "")}>
      <div className="wrap">
        {tag && <div className="eyebrow">{tag}</div>}
        <div className="between">
          <h2>{title}</h2>
          {link && (
            <Link className="more" href={link}>
              View all <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
function Cover({ title, img = 8, lead }: { title: string; img?: number; lead?: string }) {
  return (
    <section className="cover">
      <Image src={photos(img)} alt="" fill sizes="(max-width: 900px) 100vw, 56vw" loading="eager" fetchPriority="high" />
      <div className="wrap">
        <div className="eyebrow">{brand().tradingName} · Brampton &amp; the GTA</div>
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
    </section>
  );
}
const services = [
  ["Buy a Home", "/buy", "6", "Compare homes and plan your first viewing."],
  ["Sell Your Home", "/sell", "1", "Set a price and prepare for showings."],
  ["Rent a Property", "/rent", "13", "Explore rentals and prepare your application."],
];
const choices = [
  ["Detached", "/properties?type=Detached", "5"],
  ["Condominiums", "/properties?type=Condo", "2"],
  ["Townhouses", "/properties?type=Townhouse", "10"],
];
const area = (name: string) => "/properties?city=Brampton&q=" + encodeURIComponent(name);
const places = [
  ["Brampton", "/communities/brampton", "5"],
  ["Toronto", "/communities/toronto", "8"],
  ["Mississauga", "/communities/mississauga", "12"],
  ["Castlemore", area("Castlemore"), "7"],
  ["Credit Valley", area("Credit Valley"), "9"],
  ["Springdale", area("Springdale"), "4"],
  ["Mount Pleasant", area("Mount Pleasant"), "13"],
  ["Heart Lake", area("Heart Lake"), "1"],
  ["Bram West", area("Bram West"), "3"],
];
function Locations({ all = false }) {
  return (
    <>
      <div className="places">
        {places.map(([name, href, pic], index) => (
          <Link key={name} href={href} className="tile">
            <Image
              fill
              sizes={index === 0 ? "(max-width: 1100px) 90vw, 40vw" : "(max-width: 1100px) 45vw, 36vw"}
              src={photos(+pic)}
              alt=""
            />
            <h3>{name}</h3>
          </Link>
        ))}
      </div>
      <small className="block mt-4">Photographs are illustrative and do not show specific listings.</small>
      {all && (
        <div className="tools">
          {Object.keys(cities)
            .slice(3)
            .map((x) => (
              <Link
                className="outline-btn"
                href={"/communities/" + slug(x)}
                key={x}
              >
                {x}
              </Link>
            ))}
        </div>
      )}
    </>
  );
}
async function Market({ city }: { city?: string }) {
  const stats = await db.property.aggregate({
    where: {
      ...visible,
      ...(city ? { city } : {}),
      purpose: "Buy",
      demo: false,
    },
    _avg: { price: true },
    _count: true,
  });
  return (
    <p>
      {stats._count
        ? stats._count +
          " active sale listings · " +
          money(Number(stats._avg.price)) +
          " average asking price in our inventory."
        : "No live sale records available for this market."}{" "}
      Inventory figures represent this brokerage only.
    </p>
  );
}
async function Agents() {
  const list = await db.user.findMany({
    where: { site, role: "Agent", active: true },
    select: { name: true, profile: true },
  });
  return list.length ? (
    <div className="cards">
      {list.map(({ name, profile }, i) => (
        <article className="panel" key={i}>
          <h3>{name}</h3>
          <p>{String((profile as any)?.bio || "")}</p>
          <p>{String((profile as any)?.availability || "")}</p>
          <Link href="/consultation">Request a consultation →</Link>
        </article>
      ))}
    </div>
  ) : (
    <p>
      For help choosing an agent,{" "}
      <Link className="underline" href="/contact">
        contact the office
      </Link>
      .
    </p>
  );
}
async function Home() {
  const b = brand();
  const content = await db.content.findMany({
    where: { site, published: true },
    orderBy: { updated: "desc" },
  });
  const hero = content.find((x) => x.kind === "Hero"),
    hidden = content.filter((x) => x.kind === "Hide").map((x) => x.title);
  const groups: [number, Query, string][] = [
    [0, { featured: "1" }, "/properties?featured=1"],
    [1, {}, "/properties"],
    [2, { luxury: "1" }, "/luxury"],
    [6, { open: "1" }, "/open-houses"],
    [7, { purpose: "Pre-construction" }, "/pre-construction"],
  ];
  const inventory = await Promise.all(
    groups.map(async ([i, q, url]) => {
      const { rows } = await search(q, 3);
      return { i, url, rows: rows.filter((property) => !property.demo) };
    }),
  );
  const on = (i: number) => !hidden.includes(sections[i]);
  const list = (i: number) => {
    const g = inventory.find((x) => x.i === i)!;
    if (!on(i)) return null;
    if (g.rows.length)
      return (
        <Band title={sections[i]} link={g.url}>
          <Cards items={serialize(g.rows)} />
        </Band>
      );
    return i === 0 ? (
      <section className="band slim cream">
        <div className="wrap between">
          <div>
            <h2>{sections[i]}</h2>
            <p>There are no featured homes right now. Tell Suman what you’re looking for.</p>
          </div>
          <div className="tools">
            <Link href="/buy" className="btn">Request a shortlist</Link>
            <Link href={g.url} className="outline-btn">View all</Link>
          </div>
        </div>
      </section>
    ) : null;
  };
  const posts = (kind: string) =>
    content.filter((x) => x.kind === kind).slice(0, 3);
  return (
    <>
      <Hero
        headline={hero?.title}
        image={hero?.image || undefined}
        office={{ broker: b.broker }}
      />
      {list(0)}
      {list(1)}
      {list(2)}
      {on(8) && (
        <Band title="Move on your terms">
          <div className="journeys">
            {services.map(([title, href, pic, copy], index) => (
              <Link key={href} href={href}>
                <div className="picture"><Image fill sizes="(max-width: 720px) 90vw, (max-width: 1600px) 29vw, 460px" src={photos(+pic)} alt="" /></div>
                <h3><small>0{index + 1}</small>{title}<ArrowRight size={20} aria-hidden="true" /></h3>
                <p>{copy}</p>
              </Link>
            ))}
          </div>
        </Band>
      )}
      {on(3) && (
        <section className="band kinds-band">
          <div className="wrap kinds">
            <h2>Find your kind of home</h2>
            <ul>
              {choices.map(([title, url, pic]) => (
                <li key={url}>
                  <Link href={url}>
                    <Image width={104} height={78} src={photos(+pic)} alt="" />
                    {title}
                    <ArrowRight size={20} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {on(4) && (
        <Band title="Explore the GTA" link="/communities" cream>
          <Locations />
        </Band>
      )}
      {on(1) && <HomeFilm />}
      {on(8) && <FreeServices />}
      {on(10) && (
        <section className="wrap valuation-split" aria-labelledby="home-valuation">
          <div className="valuation-intro">
            <div className="eyebrow">Home valuation</div>
            <h2 id="home-valuation">What&apos;s Your Home Worth?</h2>
            <p>Discover your property&apos;s estimated market value with a complimentary, no-obligation home valuation.</p>
            <Image
              className="valuation-photo"
              src="/photos/web/0.jpg"
              width={1800}
              height={1200}
              alt="Modern two-storey home with a terrace overlooking a pool"
              sizes="(max-width: 900px) 90vw, (max-width: 1600px) 41vw, 660px"
            />
            <Link href="/valuation" className="more">More about home valuation <span aria-hidden="true">→</span></Link>
          </div>
          <div className="valuation-form">
            <Inquiry kind="Seller" defaults={{}} />
          </div>
        </section>
      )}
      {on(5) && (
        <Band title="Search by location" link="/properties/map" cream>
          <ListingMap height={460} label="Listings across the Greater Toronto Area" />
        </Band>
      )}
      {list(6)}
      {list(7)}
      {on(8) && (
        <section className="band">
          <div className="wrap"><HomeBrochure /></div>
        </section>
      )}
      {(on(9) || on(11) || on(13)) && (
        <section className="band trio-band">
          <div className="wrap trio">
            {on(9) && (
              <div>
                <h2>Why SUMAN Homes</h2>
                <p><b>{b.promise}</b></p>
                <p>
                  Search on your own terms. Compare costs and trade-offs, then share
                  your plans with Suman when you’re ready.
                </p>
                <Link className="more" href="/about">About Suman <span aria-hidden="true">→</span></Link>
              </div>
            )}
            {on(11) && (
              <div>
                <h2>Our agents</h2>
                <Agents />
                <Link className="more" href="/agents">View all <span aria-hidden="true">→</span></Link>
              </div>
            )}
            {on(13) && (
              <div>
                <h2>Market insights</h2>
                <Market />
                <Link className="more" href="/insights">View all <span aria-hidden="true">→</span></Link>
              </div>
            )}
          </div>
        </section>
      )}
      {on(12) && (
        <section className="band cream">
          <div className="wrap">
            <h2>Plan your budget</h2>
            <p>Estimate payments, affordability and closing costs, and compare rates before you start viewing.</p>
            <details className="fold">
              <summary>Mortgage calculator</summary>
              <Calculator />
            </details>
          </div>
        </section>
      )}
      {on(14) && posts("Testimonial").length > 0 && (
        <Band title="Client stories">
          {posts("Testimonial").map((x) => (
            <blockquote key={x.id}>
              {x.body} — {x.title}
            </blockquote>
          ))}
        </Band>
      )}
      {on(15) && (
        <Band title="From the journal" link="/blog">
          <Articles rows={posts("Blog")} />
        </Band>
      )}
      {on(16) && (
        <section className="band cream">
          <div className="wrap faq">
            <h2>Common questions</h2>
            <div>
              {[
                ...posts("FAQ"),
                {
                  title: "How do I arrange a viewing?",
                  body: "Open a listing and request a time. An agent must confirm your appointment.",
                },
                {
                  title: "Where do prices come from?",
                  body: "Listings show the asking price supplied by the authorized source. Demo records are labelled and excluded from market figures.",
                },
              ].map((x, i) => (
                <details key={i}>
                  <summary>{x.title}</summary>
                  <p>{x.body}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
      {(on(17) || on(18)) && (
        <section className="band">
          <div className="wrap closing">
            {on(18) && (
              <div>
                <h2>Let’s plan your next move</h2>
                <div className="tools">
                  <Link href="/consultation" className="btn">Book a consultation</Link>
                  <Link href="/contact" className="outline-btn">Contact {b.broker}</Link>
                </div>
              </div>
            )}
            {on(17) && (
              <div>
                <h2>Get market updates</h2>
                <Newsletter
                  sms={
                    !!(
                      process.env.TWILIO_ACCOUNT_SID &&
                      process.env.TWILIO_AUTH_TOKEN &&
                      process.env.TWILIO_FROM
                    )
                  }
                  whatsapp={
                    !!(
                      process.env.TWILIO_ACCOUNT_SID &&
                      process.env.TWILIO_AUTH_TOKEN &&
                      process.env.TWILIO_WHATSAPP
                    )
                  }
                />
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
function Articles({
  rows,
}: {
  rows: { title: string; body: string; image?: string | null }[];
}) {
  return (
    <div className="cards articles">
      {(rows.length
        ? rows
        : [
            {
              title: "Before your first viewing",
              body: "Set a monthly limit including property taxes and maintenance. Visit the neighbourhood at different hours. Ask about past renovations and review documents with a professional.",
              image: photos(2),
            },
          ]
      ).map((x, i) => (
        <article key={i}>
          {x.image && (
            <img src={x.image} alt="" loading="lazy" />
          )}
          <h3>{x.title}</h3>
          <p className="whitespace-pre-line">{x.body}</p>
        </article>
      ))}
    </div>
  );
}
async function Results({ q }: { q: Query }) {
  const { rows, page, total } = await search(q);
  const link = (k: string, v: string) =>
    "/properties?" + new URLSearchParams({ ...q, [k]: v }).toString();
  const params = new URLSearchParams(q);
  params.delete("page");
  params.delete("view");
  return (
    <div className="wrap band">
      <h1>
        {q.open
          ? "Open houses"
          : q.luxury
            ? "Luxury homes"
            : q.purpose || "Properties"}
      </h1>
      <Filters q={q} />
      <div className="between">
        <b>{total} results</b>
        <div className="tools">
          {["grid", "list", "map"].map((v) => (
            <Link
              key={v}
              className={(q.view || "grid") === v ? "btn" : "outline-btn"}
              href={link("view", v)}
            >
              {v}
            </Link>
          ))}
          <Save kind="Search" id={params.toString() || "all"} data={q} />
        </div>
      </div>
      {q.view === "map" && (
        <ListingMap
          height={480}
          query={Object.fromEntries(Object.entries(q).filter(([k]) => ["purpose", "type", "city", "min", "max", "beds", "baths", "status", "open", "q"].includes(k)))}
        />
      )}
      <Cards
        items={serialize(rows)}
        list={q.view === "list" || q.view === "map"}
      />
      <div className="tools">
        {page > 1 && (
          <Link href={link("page", String(page - 1))}>← Previous</Link>
        )}
        {total > 12 && <span>Page {page}</span>}
        {page * 12 < total && (
          <Link href={link("page", String(page + 1))}>Next →</Link>
        )}
      </div>
    </div>
  );
}
async function Property({ id }: { id: string }) {
  const x = await db.property.findFirst({
    where: { ...published, slug: id },
    include: { agent: { select: { name: true } } },
  });
  if (!x) notFound();
  const u = await current();
  if (u)
    await db.preference.upsert({
      where: {
        site_userId_kind_key: { site, userId: u.id, kind: "Recent", key: x.id },
      },
      create: { site, userId: u.id, kind: "Recent", key: x.id, data: {} },
      update: { updated: new Date() },
    });
  const tours = x.demo
    ? 0
    : await db.propertyVirtualTour.count({ where: { site, propertyId: x.id, published: true, authorized: true } });
  const similar = await db.property.findMany({
    where: {
      ...visible,
      id: { not: x.id },
      purpose: x.purpose,
      OR: [{ city: x.city }, { type: x.type }],
    },
    take: 3,
  });
  return (
    <div className="wrap band">
      {!x.demo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "RealEstateListing",
              name: x.title,
              description: x.description,
              image: x.photos,
              datePosted: x.created,
              offers: {
                "@type": "Offer",
                price: String(x.price),
                priceCurrency: "CAD",
              },
            }).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <div className="listing-head">
        <div>
          <div className="eyebrow">
            {x.demo ? "Illustrative example · " : ""}
            {x.type} · {x.status}
          </div>
          <h1>{x.title}</h1>
          <p>
            {x.address}, {x.city}, ON {x.postal}
          </p>
        </div>
        <div>
          <strong className="listing-price">
            {money(Number(x.price))}
            {x.purpose === "Rent" ? "/mo" : ""}
          </strong>
          <div className="tools">
            <Save id={x.id} />
            <Save kind="Compare" id={x.id} />
            <Share />
          </div>
        </div>
      </div>
      <Gallery photos={x.photos} title={x.title} />
      <div className="duo listing-body">
        <div>
          <ul className="listing-facts">
            <li><BedDouble size={22} aria-hidden="true" /><span><b>{x.beds}</b> beds</span></li>
            <li><Bath size={22} aria-hidden="true" /><span><b>{x.baths}</b> baths</span></li>
            <li><Maximize size={20} aria-hidden="true" /><span><b>{x.size.toLocaleString("en-CA")}</b> ft²</span></li>
            <li><CarFront size={22} aria-hidden="true" /><span><b>{x.parking}</b> parking</span></li>
          </ul>
          <h2>About this home</h2>
          {x.amenities.length > 0 && <p>{x.amenities.join(" · ")}</p>}
          <p>{x.description}</p>
          <p>
            Source {x.reference} · Updated{" "}
            {x.updated.toLocaleDateString("en-CA")} {x.mls && " · MLS " + x.mls}
          </p>
          {x.agent && <p>Listed by {x.agent.name}</p>}
          {x.openAt && (
            <p>
              Open house ·{" "}
              {x.openAt.toLocaleString("en-CA", {
                timeZone: "America/Toronto",
              })}{" "}
              Toronto time
            </p>
          )}
          {Object.entries(x.detail as Record<string, string>).map(
            ([k, v]) =>
              v && (
                <p key={k}>
                  <b>{k} </b>
                  {v.startsWith("https://") ? (
                    <a className="underline" href={v}>
                      Open {k} ↗
                    </a>
                  ) : (
                    v
                  )}
                </p>
              ),
          )}
          {x.attribution && (
            <small className="block attribution">
              {x.listingBrokerage ? "Listing brokerage: " + x.listingBrokerage + ". " : ""}
              {x.attribution}
              {(() => {
                const link = (x.detail as Record<string, string>)?.["More information"];
                return x.sourceKey === "crea-ddf" && typeof link === "string" && /^https:\/\/(www\.)?realtor\.ca\//.test(link) ? (
                  <>
                    {" "}
                    <a className="underline" href={link} target="_blank" rel="noopener">
                      View on REALTOR.ca ↗
                    </a>
                  </>
                ) : null;
              })()}
            </small>
          )}
          <div className="tools">
            {tours > 0 && (
              <Link className="btn" href={"/properties/" + x.slug + "/virtual-tour"}>
                Virtual tour
              </Link>
            )}
            <Link className="outline-btn" href={"/properties/" + x.slug + "/brochure"}>
              Property brochure
            </Link>
            <a className="outline-btn" href={"/api/v1/brochure?id=" + x.id}>
              Text summary
            </a>
            {process.env.WHATSAPP_NUMBER && (
              <a
                href={
                  "https://wa.me/" +
                  process.env.WHATSAPP_NUMBER +
                  "?text=" +
                  encodeURIComponent(x.title)
                }
              >
                WhatsApp
              </a>
            )}
            {Object.hasOwn(cities, x.city) && (
              <Link href={"/communities/" + slug(x.city)}>
                Explore {x.city} →
              </Link>
            )}
          </div>
          <h2 className="pt-6">Location &amp; neighbourhood</h2>
          <PropertyLocationMap id={x.id} price={Number(x.price)} purpose={x.purpose} />
        </div>
        {x.status === "Active" ? (
          <Inquiry
            kind={
              x.purpose === "Pre-construction"
                ? "Development"
                : x.openAt
                  ? "Open house"
                  : "Viewing"
            }
            propertyId={x.id}
            city={x.city}
          />
        ) : (
          <Link className="outline-btn" href="/buy">
            Request similar homes →
          </Link>
        )}
      </div>
      {x.purpose === "Buy" && <Calculator price={Number(x.price)} />}
      <div className="pt-14">
        <h2>Similar properties</h2>
        <Cards items={serialize(similar)} />
      </div>
    </div>
  );
}
function Login({ q }: { q: Query }) {
  const mode = q.verify
    ? "verify"
    : q.reset
      ? "reset"
      : ["forgot", "register"].includes(q.mode)
        ? q.mode
        : "login";
  const label = {
    login: "Sign in",
    register: "Create account",
    forgot: "Request password reset",
    reset: "Set password",
    verify: "Verify email",
  }[mode as "login"];
  return (
    <div className="auth-layout">
      <div className="auth-photo">
        <Image src={photos(10)} alt="" fill sizes="50vw" />
      </div>
      <div className="auth-form">
        <h1>{label}</h1>
        <p role="status">{q.message}</p>
        <form action={account} className="space-y-4">
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="token" value={q.reset || q.verify || ""} />
          {mode === "register" && (
            <>
              <label>
                Name
                <input name="name" required />
              </label>
              <label>
                Account type
                <select name="role">
                  {["Buyer", "Seller", "Landlord", "Tenant"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          {!["reset", "verify"].includes(mode) && (
            <label>
              Email
              <input required type="email" name="email" />
            </label>
          )}
          {!["forgot", "verify"].includes(mode) && (
            <label>
              Password {mode !== "login" && "(12 characters minimum)"}
              <input type="password" name="password" minLength={12} required />
            </label>
          )}
          {mode === "login" && (
            <label>
              Authenticator code (if enabled)
              <input name="code" />
            </label>
          )}
          <button className="btn">{label}</button>
        </form>
        {process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && (
          <form action={google}>
            <button className="outline-btn mt-4">Continue with Google</button>
          </form>
        )}
        <div className="tools">
          {mode !== "login" && <Link href="/login">Sign in</Link>}
          <Link href="/login?mode=register">Register</Link>
          <Link href="/login?mode=forgot">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
}
export default async function Page({ params, searchParams }: Props) {
  const path = (await params).path || [];
  if (path.length > 2) notFound();
  const [key, id] = path,
    q = Object.fromEntries(
      Object.entries(await searchParams).filter(
        ([, v]) => typeof v === "string",
      ),
    );
  if (!key) return <Home />;
  if (key === "property" && id) return <Property id={id} />;
  if ((id && key !== "communities") || !Object.hasOwn(titles, key)) notFound();
  if (key === "login") return <Login q={q} />;
  if (["properties", "luxury", "open-houses", "pre-construction"].includes(key))
    return (
      <Results
        q={{
          ...q,
          ...(key === "luxury"
            ? { luxury: "1" }
            : key === "open-houses"
              ? { open: "1" }
              : key === "pre-construction"
                ? { purpose: "Pre-construction" }
                : {}),
        }}
      />
    );
  const kind: Query = {
    buy: "Buyer",
    sell: "Seller",
    rent: "Tenant",
    landlord: "Landlord",
    approval: "Pre-approval",
    valuation: "Seller",
    consultation: "Consultation",
    invest: "Investor",
    contact: "Contact",
  };
  const city =
    id && key === "communities"
      ? Object.keys(cities).find((x) => slug(x) === id)
      : undefined;
  if (id && !city) notFound();
  if (key === "valuation" || key === "contact") {
    const b = brand();
    const valuation = key === "valuation";
    return (
      <>
        <Cover
          title={valuation ? "How Much Is Your Home Worth?" : "Let's Discuss Your Real Estate Goals"}
          img={valuation ? 5 : 8}
          lead={
            valuation
              ? "Request a complimentary, no-obligation home valuation and discover your property's estimated market value."
              : `Speak with ${b.broker} about buying, selling or renting in Brampton.`
          }
        />
        <div className="wrap band">
          <div className="duo form-duo">
            <Inquiry kind={kind[key]} address={q.q} defaults={q} />
            <BrokerCard />
          </div>
        </div>
        {!valuation && (
          <Band title="Visit our office" tag="Location" cream>
            <OfficeMap lat={b.lat} lng={b.lng} name={b.advertisedName} address={b.address} />
          </Band>
        )}
      </>
    );
  }
  const content = await db.content.findMany({
    where: {
      site,
      published: true,
      kind:
        key === "blog"
          ? "Blog"
          : key === "insights"
            ? "Insight"
            : city
              ? "Community"
              : "Page",
      ...(city || !["blog", "insights"].includes(key)
        ? { slug: city ? id : key }
        : {}),
    },
    orderBy: { updated: "desc" },
  });
  if (key === "agents") {
    const b = brand();
    return (
      <div className="about-pages agent-directory">
        <section className="wrap profile-grid">
          <Portrait caption={false} />
          <div className="profile-copy">
            <div className="eyebrow">{b.tradingName} · Brampton</div>
            <h1>Our agents</h1>
            <h2>{b.broker}</h2>
            <p className="profile-role">{b.designation} <span>{b.advertisedName}</span></p>
            <ContactList />
            <div className="tools">
              <Link href="/consultation" className="btn">Book a consultation</Link>
              <Link href="/about" className="outline-btn">About Suman</Link>
            </div>
          </div>
        </section>
        <section className="band cream">
          <div className="wrap">
            <h2>Find an agent</h2>
            <Agents />
          </div>
        </section>
      </div>
    );
  }
  if (key === "blog") {
    return (
      <div className="about-pages journal-page wrap">
        <div className="eyebrow">{brand().tradingName} · Brampton and the GTA</div>
        <h1>The journal</h1>
        <Articles rows={content} />
      </div>
    );
  }
  if (key === "consultation") {
    return (
      <div className="about-pages booking-page">
        <div className="wrap page-columns">
          <div>
            <div className="eyebrow">Talk with {brand().broker}</div>
            <h1>{titles[key]}</h1>
            {content[0]?.title && content[0].title !== titles[key] && <h2>{content[0].title}</h2>}
            <p className="lead">{content[0]?.body || "Tell us about your plans for buying, selling or renting. Choose a preferred time and we’ll contact you to confirm your appointment."}</p>
            <Image src={photos(6)} width={1150} height={863} alt="" sizes="(max-width: 900px) 90vw, 38vw" />
            <Link href="/calculator" className="more">Calculate costs →</Link>
          </div>
          <Inquiry kind={kind[key]} address={q.q} defaults={q} />
        </div>
      </div>
    );
  }
  const copy: Query = {
    buy: "Start with your monthly budget. Check financing, compare recent sales and ask to review disclosures before making an offer.",
    sell: "Request a pricing review. Plan photography, presentation, publication and a showing schedule with an agent.",
    valuation:
      "We compare recent authorized sales by city, home type and size when enough data is available.",
    rent: "Share your rental needs. Confirm lease terms, included utilities, deposits and move-in dates before signing. Do not submit sensitive documents here.",
    about:
      "SUMAN Homes brings Brampton and GTA property search, private shortlists and one-to-one consultations together.",
    privacy:
      "We use the details you provide to respond to requests. Marketing requires a separate subscription. Chats are recorded. Contact the office to request access, correction or deletion.",
    terms:
      "Confirm availability, pricing and property details with an agent. Calculations are illustrations only. Requests require confirmation.",
  };
  return (
    <>
      <Cover
        title={city || titles[key]}
        img={key === "buy" ? 6 : key === "sell" ? 5 : 8}
      />
      <div className="wrap band">
        {key === "calculator" ? (
          <Calculator />
        ) : city ? (
          <>
            <p>{content[0]?.body || cities[city]}</p>
            <Market city={city} />
            <Link href={"/properties?city=" + city} className="btn">
              Search {city}
            </Link>
            <Cards items={serialize((await search({ city }, 6)).rows)} />
          </>
        ) : key === "communities" ? (
          <Locations all />
        ) : key === "insights" ? (
          <>
            <Market />
            <Articles rows={content} />
          </>
        ) : (
          <div className="duo">
            <div>
              <h2>{content[0]?.title || titles[key]}</h2>
              <p>{content[0]?.body || copy[key]}</p>
              <div className="tools">
                {key === "rent" && (
                  <>
                    <Link className="btn" href="/properties?purpose=Rent">
                      Browse rentals
                    </Link>
                    <Link href="/landlord">Register as landlord →</Link>
                  </>
                )}
                {key === "buy" && (
                  <>
                    <Link className="btn" href="/properties">
                      Search homes
                    </Link>
                    <Link href="/approval">Pre-approval →</Link>
                    <Link href="/invest">Invest →</Link>
                  </>
                )}
                <Link href="/calculator">Calculate costs →</Link>
              </div>
            </div>
            {kind[key] ? (
              <Inquiry kind={kind[key]} address={q.q} defaults={q} />
            ) : (
              <Link href="/contact">Contact us →</Link>
            )}
          </div>
        )}
      </div>
    </>
  );
}

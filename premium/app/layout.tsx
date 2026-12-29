import "./globals.css";
import "./design.css";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import type { Metadata } from "next";
import { Header, Client } from "@/components/site";
import { ContactList } from "@/components/broker";
import { current } from "@/auth";
import { db, site, origin } from "@/lib/db";
import { Tracking } from "@/components/tracking";
import Link from "next/link";
import { brand as brandInfo } from "@/lib/brand";
export const dynamic = "force-dynamic";
const font = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", variable: "--body-font" });
const display = Playfair_Display({ subsets: ["latin"], display: "swap", variable: "--heading-font" });
const info = brandInfo();
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  verification: { google: process.env.SEARCH_CONSOLE_ID },
  title: {
    default: `${info.broker}, Real Estate Broker in Brampton | ${info.tradingName}`,
    template: `%s | ${info.tradingName}`,
  },
  description: `${info.broker} is a real estate broker in Brampton with ${info.advertisedName}. Search homes for sale and request a free home valuation.`,
  openGraph: {
    type: "website",
    locale: "en_CA",
    siteName: info.tradingName,
    images: [{ url: "/photos/web/3.jpg", alt: "Residential home exterior" }],
  },
  twitter: { card: "summary_large_image" },
};
const explore = ["Home", "Buy", "Sell", "Rent", "Communities", "About", "Contact", "Brochure"];
const more = [
  ["Free Home Valuation", "valuation"],
  ["Properties", "properties"],
  ["Map search", "properties/map"],
  ["Luxury homes", "luxury"],
  ["Pre-construction", "pre-construction"],
  ["Open houses", "open-houses"],
  ["Market insights", "insights"],
  ["Mortgage calculator", "calculator"],
  ["Our agents", "agents"],
  ["Journal", "blog"],
  ["Consultation", "consultation"],
];
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, row] = await Promise.all([
    current(),
    db.brokerage.findUnique({ where: { key: site } }),
  ]);
  const office = brandInfo();
  const name = row?.name || office.tradingName;
  const schema = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: `${name} - ${office.broker}, ${office.designation}`,
    url: origin,
    image: origin + office.portrait,
    telephone: office.mobile,
    email: office.email,
    address: office.postal
      ? {
          "@type": "PostalAddress",
          streetAddress: office.postal.street,
          addressLocality: office.postal.city,
          addressRegion: office.postal.region,
          postalCode: office.postal.code,
          addressCountry: office.postal.country,
        }
      : office.address,
    areaServed: office.serviceArea,
    parentOrganization: { "@type": "RealEstateAgent", name: office.advertisedName, telephone: office.phone, address: office.address },
  };
  return (
    <html lang="en-CA" className={`${font.variable} ${display.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll("<", "\\u003c") }}
        />
        <Client key={user?.id || "guest"} brand={name}>
          <Header
            user={!!user}
            brand={name}
            office={{ mobile: office.mobile, logo: office.logo, advertisedName: office.advertisedName }}
          />
          <main>{children}</main>
          <footer>
            <div className="wrap footer-main">
              <div>
                <h2>{name}</h2>
                <p>{office.tagline}</p>
                <p>
                  <b>{office.broker}</b>
                  <br />
                  {office.designation}
                  <br />
                  {office.advertisedName}
                </p>
                <img className="footer-logo" src={office.logo} width={863} height={586} alt="RE/MAX Gold" />
              </div>
              <nav aria-label="Quick links">
                <h3>Quick links</h3>
                {explore.map((t) => (
                  <Link key={t} href={t === "Home" ? "/" : "/" + t.toLowerCase()}>
                    {t}
                  </Link>
                ))}
              </nav>
              <nav aria-label="Properties and tools">
                <h3>Properties and tools</h3>
                {more.map(([t, url]) => (
                  <Link key={t} href={"/" + url}>
                    {t}
                  </Link>
                ))}
              </nav>
              <div>
                <h3>Contact</h3>
                <ContactList />
              </div>
            </div>
            <div className="wrap footer-legal">
              <p>
                {name} is the marketing name of {office.broker}, {office.designation}, {office.advertisedName}. Not intended to
                solicit buyers or sellers currently under contract with a brokerage. RE/MAX marks belong to their owners and are
                used by {office.broker} as an affiliated broker.
              </p>
              <div>
                <Link href="/privacy">Privacy policy</Link>
                <Link href="/terms">Terms</Link>
                <Link href="/resources/reco-information-guide">RECO Information Guide</Link>
              </div>
              <p>Website technology partner: {office.technologyPartner}. Not affiliated with the brokerage&apos;s real estate services.</p>
            </div>
          </footer>
          <Tracking />
        </Client>
      </body>
    </html>
  );
}

import { ArrowRight, ArrowUpRight, BookOpen, FileText, Search } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "RECO Information Guide",
  description: "Read the Real Estate Council of Ontario's Information Guide before working with a brokerage in Ontario. Learn about representation agreements, client responsibilities and complaints.",
  alternates: { canonical: "/resources/reco-information-guide" },
};
const guide = "https://www.reco.on.ca/wp-content/uploads/RECO-Information-Guide.pdf";
const editions = "https://www.reco.on.ca/about/what-we-do/plans-and-publications/reco-information-guide/";

// The PDF includes an unnumbered cover before printed page 1.
const chapters = [
  { page: 2, title: "Working with an agent", detail: "Services you can expect and your responsibilities as a client." },
  { page: 4, title: "Representing yourself", detail: "What the other party’s agent can and cannot do for you." },
  { page: 6, title: "Before you sign", detail: "What to check in an agreement, including fees and how long it lasts." },
  { page: 9, title: "Multiple representation", detail: "What changes when an agent or brokerage represents more than one client in a transaction." },
  { page: 11, title: "Raising a concern", detail: "How to contact the brokerage or file a complaint with RECO." },
];

export default function RecoGuide() {
  const b = brand();
  return (
    <div className="about-pages guide-page">
      <div className="wrap guide-layout">
        <section className="guide-intro">
          <div className="eyebrow">Ontario consumer information</div>
          <h1>RECO Information Guide</h1>
          <p className="lead">
            Buying or selling a home in Ontario? The Real Estate Council of Ontario (RECO)
            explains who represents you, what you’re signing and where to get help.
          </p>
          <p>
            Your agent must give you the guide and walk you through it before providing
            services or assistance.
          </p>
          <a className="btn" href={guide} target="_blank" rel="noopener">
            <FileText size={19} aria-hidden="true" /> Read the guide (PDF) <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a className="more" href={editions} target="_blank" rel="noopener">
            View all RECO editions <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </section>
        <section className="guide-index">
          <h2><BookOpen aria-hidden="true" /> Inside the guide</h2>
          <p>Each topic opens the official residential PDF in a new tab.</p>
          <ol>
            {chapters.map(({ page, title, detail }) => (
              <li key={page}>
                <a href={`${guide}#page=${page + 1}`} target="_blank" rel="noopener">
                  <strong>{title}</strong>
                  <span>Page {page} <ArrowUpRight size={15} aria-hidden="true" /></span>
                  <p>{detail}</p>
                </a>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <div className="guide-support">
        <div className="wrap">
          <section>
            <h2>Check an agent’s registration</h2>
            <p>Search RECO’s public register by name to check an agent or brokerage in Ontario.</p>
            <a className="outline-btn" href="https://registrantsearch.reco.on.ca/" target="_blank" rel="noopener">
              <Search size={17} aria-hidden="true" /> Search the register <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </section>
          <section>
            <h2>Questions about the guide?</h2>
            <p>{b.advertisedName || b.tradingName}{b.address && <><br />{b.address}</>}</p>
            <Link className="outline-btn" href="/contact">Contact us <ArrowRight size={17} aria-hidden="true" /></Link>
          </section>
        </div>
      </div>
    </div>
  );
}

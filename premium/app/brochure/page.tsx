import Image from "next/image";
import { BrochureViewer } from "@/components/brochure-viewer";
import { Inquiry } from "@/components/forms";
import { ContactList } from "@/components/broker";
import { brand } from "@/lib/brand";
import Link from "next/link";
import type { Metadata } from "next";

const pdfUrl = "/brochures/SUMAN_Homes_Premium_24_Page_Brochure.pdf";

export const metadata: Metadata = {
  title: "SUMAN Homes Brochure | Home Inspiration Guide",
  description: "View or download the 24-page SUMAN Homes property inspiration guide from Suman Karki, Real Estate Broker in Brampton.",
  alternates: { canonical: "/brochure" },
};

export default function BrochurePage() {
  const b = brand();
  return (
    <div>
      <section className="band cream">
        <div className="wrap brochure-hero">
          <div>
            <h1>The SUMAN Homes brochure</h1>
            <p>
              A 24-page property inspiration guide with interiors, outdoor spaces and floor plan ideas. Its images are
              AI-generated concepts, not a live property listing.
            </p>
            <div className="tools brochure-hero-actions">
              <a className="btn" href={pdfUrl} download="SUMAN_Homes_Premium_24_Page_Brochure.pdf">Download brochure</a>
              <a className="outline-btn" href="#read">Show brochure</a>
            </div>
          </div>
          <figure className="brochure-photo">
            <Image src="/photos/6.webp" width={1150} height={863} sizes="(max-width: 900px) 90vw, 45vw" loading="eager" alt="" />
            <figcaption>24 pages · PDF, 6 MB · Full resolution, original page order</figcaption>
          </figure>
        </div>
      </section>
      <section className="band" id="read">
        <div className="wrap">
          <BrochureViewer title="SUMAN Homes brochure" pdfUrl={pdfUrl} />
        </div>
      </section>
      <section className="band" id="broker">
        <div className="wrap">
          <div className="eyebrow">Your broker</div>
          <h2>{b.broker}</h2>
          <p className="designation">{b.designation} | {b.advertisedName}</p>
          <p className="lead">{b.tagline}</p>
          <ContactList />
        </div>
      </section>
      <section className="band cream" id="consultation">
        <div className="wrap max-w-3xl">
          <div className="eyebrow">Talk to us</div>
          <h2>Request a consultation</h2>
          <Inquiry kind="Buyer" defaults={{}} />
          <small className="block mt-4">
            The brochure is general information and does not replace professional advice or the{" "}
            <Link className="underline" href="/resources/reco-information-guide">RECO Information Guide</Link>.
          </small>
        </div>
      </section>
    </div>
  );
}

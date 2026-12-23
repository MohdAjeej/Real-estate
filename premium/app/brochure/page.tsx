import { BrochureViewer } from "@/components/brochure-viewer";
import { Inquiry } from "@/components/forms";
import Link from "next/link";
import type { Metadata } from "next";

const pdfUrl = "/brochures/Cleaned_Brochure.pdf";

export const metadata: Metadata = {
  title: "Brochure | Greater Toronto Real Estate",
  description: "View or download the complete 24-page brochure PDF.",
  alternates: { canonical: "/brochure" },
};

export default function BrochurePage() {
  return (
    <div>
      <section className="band cream">
        <div className="wrap brochure-hero">
          <div>
            <div className="eyebrow">Brochure</div>
            <h1>Explore the complete brochure</h1>
            <p>Browse all 24 pages in the original PDF, or download the same file to read offline.</p>
            <div className="tools brochure-hero-actions">
              <a className="btn" href={pdfUrl} download="Cleaned_Brochure.pdf">Download brochure</a>
              <a className="outline-btn" href="#read">Show brochure</a>
            </div>
          </div>
          <aside className="brochure-file-card" aria-label="Brochure file details">
            <span className="eyebrow">Original document</span>
            <strong>24 pages</strong>
            <span>PDF · 26.4 MB</span>
            <span className="brochure-file-rule" />
            <span>Full resolution · Original page order</span>
          </aside>
        </div>
      </section>
      <section className="band" id="read">
        <div className="wrap">
          <BrochureViewer title="Brochure" pdfUrl={pdfUrl} />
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

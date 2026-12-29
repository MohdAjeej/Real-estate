import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function HomeBrochure() {
  return (
    <div className="home-brochure">
      <div className="home-brochure-art">
        <Image src="/photos/web/6.jpg" fill sizes="(max-width: 900px) 90vw, (max-width: 1600px) 49vw, 770px" alt="" />
      </div>
      <div className="home-brochure-copy">
        <h2>Picture the home you want</h2>
        <p>
          Browse 24 pages of interiors, outdoor spaces and floor plan ideas, with a
          checklist for your home search. Images are illustrative concepts.
        </p>
        <Link href="/brochure" className="btn">
          View brochure <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <small>Read online or download the PDF.</small>
      </div>
    </div>
  );
}

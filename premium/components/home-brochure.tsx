import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function HomeBrochure() {
  return (
    <div className="home-brochure">
      <div className="home-brochure-art" aria-hidden="true">
        <span className="home-brochure-kicker">HARBOUR · GREATER TORONTO</span>
        <div className="home-brochure-art-title">
          <span>A guide</span>
          <em>for your</em>
          next move.
        </div>
        <span className="home-brochure-rule" />
        <span className="home-brochure-edition">BUY · SELL · RENT · INVEST</span>
      </div>
      <div className="home-brochure-copy">
        <div className="eyebrow">A guide for your next move</div>
        <h3>Good decisions start with a clear plan.</h3>
        <p>
          Explore practical guidance for buying, selling, renting, and investing
          across the Greater Toronto Area.
        </p>
        <Link href="/brochure" className="btn">
          View brochure <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <small>Read online or download the PDF.</small>
      </div>
    </div>
  );
}

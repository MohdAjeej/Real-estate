import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

/** A lightweight, click-to-play editorial feature for the homepage. */
export function HomeFilm() {
  return (
    <section className="home-film" aria-labelledby="home-film-title">
      <div className="wrap home-film__layout">
        <div className="home-film__copy">
          <div className="eyebrow">A home film · Brampton</div>
          <h2 id="home-film-title">Come inside. See the neighbourhood.</h2>
          <p>
            A quiet, one-minute tour that moves from Brampton streets into a bright, welcoming home.
          </p>
          <div className="home-film__actions">
            <Link href="/properties?city=Brampton" className="gold">
              Explore Brampton homes <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <span>60 sec <i aria-hidden="true">·</i> vertical film <i aria-hidden="true">·</i> no audio</span>
          </div>
        </div>
        <div className="home-film__frame">
          <video
            controls
            playsInline
            preload="none"
            poster="/media/brampton-home-tour-poster.jpg"
            aria-label="A vertical home tour in Brampton, moving from an aerial neighbourhood view through the home’s interior."
          >
            <source src="/media/brampton-home-tour.webm" type="video/webm" />
            Your browser does not support this video. Browse Brampton homes using the link beside it.
          </video>
        </div>
      </div>
    </section>
  );
}

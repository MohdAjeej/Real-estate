import Link from "next/link";
import Image from "next/image";
import { House, ChartNoAxesCombined, Armchair, Megaphone, ScanEye, Activity, Container, Handshake } from "lucide-react";
import { Building2, Mail, MapPin, Navigation, Phone, Smartphone } from "lucide-react";
import { brand, tel } from "@/lib/brand";

export function Portrait({ caption = true, className = "" }: { caption?: boolean; className?: string }) {
  const b = brand();
  return (
    <figure className={"portrait " + className}>
      <Image src={b.portrait} unoptimized width={844} height={1054} alt={`${b.broker}, ${b.designation} with ${b.legalName} in Brampton`} />
      {caption && (
        <figcaption>
          <b>{b.broker}</b>
          <span>{b.designation}</span>
          <span>{b.advertisedName}</span>
        </figcaption>
      )}
    </figure>
  );
}

export function ContactList({ office = true }: { office?: boolean }) {
  const b = brand();
  return (
    <ul className="contact-list">
      <li><Smartphone size={19} aria-hidden="true" /><span><small>Mobile</small><a href={tel(b.mobile)}>{b.mobile}</a></span></li>
      {office && <li><Phone size={19} aria-hidden="true" /><span><small>Office</small><a href={tel(b.phone)}>{b.phone}</a></span></li>}
      <li><Mail size={19} aria-hidden="true" /><span><small>Email</small><a href={"mailto:" + b.email}>{b.email}</a></span></li>
      {office && <li><MapPin size={19} aria-hidden="true" /><span><small>Office address</small>{b.address}</span></li>}
    </ul>
  );
}

export function BrokerCard({ actions = true }: { actions?: boolean }) {
  const b = brand();
  return (
    <aside className="panel broker-card" aria-label="Broker contact details">
      <div className="broker-card-head">
        <img src={b.portrait} width={92} height={92} alt={b.broker} />
        <div>
          <h3>{b.broker}</h3>
          <p>{b.designation}<br />{b.advertisedName}</p>
        </div>
      </div>
      <ContactList />
      {actions && (
        <div className="tools">
          <a className="btn" href={b.directions} target="_blank" rel="noopener"><Navigation size={16} aria-hidden="true" /> Get Directions</a>
          <Link className="outline-btn" href="/consultation">Book a Consultation</Link>
        </div>
      )}
    </aside>
  );
}

export function MeetBroker() {
  const b = brand();
  return (
    <section className="band" id="meet-suman">
      <div className="wrap meet">
        <Portrait caption={false} />
        <div>
          <div className="eyebrow">Your Brampton real estate broker</div>
          <h2>Meet {b.broker}</h2>
          <p className="designation"><b>{b.designation}</b><br />{b.advertisedName}</p>
          <p className="years">{b.years} Years of Real Estate Experience</p>
          <p>
            With {b.years} years of real estate experience, {b.broker} helps homeowners and homebuyers navigate the
            Brampton real estate market. His approach combines local market knowledge, professional guidance and modern
            marketing strategies to help clients make informed property decisions.
          </p>
          <ContactList />
          <div className="tools">
            <a className="btn" href={tel(b.mobile)}>Speak with Suman</a>
            <Link className="outline-btn" href="/about#profile">Learn More</Link>
            <Link className="more" href="/consultation">Book a Consultation</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const serviceIcons = [House, ChartNoAxesCombined, Armchair, Megaphone, ScanEye, Activity, Container, Handshake];
const complimentary = [
  ["Free Home Valuation", "Compare nearby sales, location and the features that make your home distinct."],
  ["Current Market Environment Report", "Understand current market trends, local property prices, buyer demand and competing listings."],
  ["Home Staging", "Present your property attractively to potential buyers through professional presentation and staging support."],
  ["Precision-Targeted Marketing", "Reach relevant prospective buyers through strategic digital marketing and property promotion."],
  ["High-End Virtual Tours", "Showcase your property through professional virtual tours and immersive online viewing experiences."],
  ["Live Monitoring", "Follow listing activity and feedback as buyers tour your home."],
  ["Portable Storage Container (POD)", "Ask about temporary storage while preparing your home for showings."],
  ["Personalized Selling Support", "Work with Suman from the first walkthrough to the final negotiation."],
];
export function FreeServices() {
  return (
    <section className="band cream" id="complimentary-services">
      <div className="wrap">
        <div className="service-layout">
          <div className="service-lead">
            <h2>Preparing your home for sale</h2>
            <p>Complimentary services for selling clients, from the first valuation to the final negotiation.</p>
            <Link className="btn" href="/valuation">Get a Free Home Valuation</Link>
            <div className="service-photo"><Image src="/photos/2.webp" fill sizes="(max-width: 1100px) 90vw, 36vw" alt="Light-filled dining room arranged for a showing" /></div>
          </div>
          <div>
            <ul className="services">
              {complimentary.map(([title, text], i) => {
                const Icon = serviceIcons[i];
                return <li key={title}>
                  <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>;
              })}
            </ul>
            <small className="block mt-6">
              Offered to selling clients. The scope and any conditions for staging, marketing and virtual tours are confirmed in
              writing before you sign a listing agreement.
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BrokerageBlock() {
  const b = brand();
  return (
    <div className="brokerage">
      <img src={b.logo} width={863} height={586} alt="RE/MAX Gold" />
      <div>
        <h3><Building2 size={22} aria-hidden="true" /> {b.advertisedName}</h3>
        <p>
          {b.broker} is a {b.designation.toLowerCase()} with {b.advertisedName}. The brokerage office is in Brampton at{" "}
          {b.address}
        </p>
        <p>Office phone: <a className="underline" href={tel(b.phone)}>{b.phone}</a></p>
      </div>
    </div>
  );
}

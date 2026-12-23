import { db, site, published, origin } from "@/lib/db";
import { money } from "@/lib/data";
import { brand } from "@/lib/brand";
import { regularPayment } from "@/lib/mortgage";
import { currentRates } from "@/lib/rates";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import type { Metadata } from "next";
import { PrintButton } from "@/components/brochure-viewer";

type Props = { params: Promise<{ slug: string }> };
export const metadata: Metadata = { robots: { index: false } };

/**
 * Property-specific brochure generator. Follows the structure of a listing
 * booklet (cover → overview → details → features → rooms → floor plans →
 * location → financing → contact) using only data stored for this listing.
 * Sections with no data are omitted rather than filled with placeholders.
 * Print or "Save as PDF" from the browser produces an A4 document.
 */
export default async function PropertyBrochure({ params }: Props) {
  const p = await db.property.findFirst({ where: { ...published, slug: (await params).slug }, include: { agent: { select: { name: true, email: true } } } });
  if (!p) notFound();
  const b = brand();
  const url = origin + "/property/" + p.slug;
  const tourUrl = origin + "/properties/" + p.slug + "/virtual-tour";
  const [tours, plans, rates] = await Promise.all([
    db.propertyVirtualTour.count({ where: { site, propertyId: p.id, published: true, authorized: true } }),
    db.floorPlan.findMany({ where: { tour: { site, propertyId: p.id, published: true, authorized: true } }, orderBy: { order: "asc" } }),
    currentRates().catch(() => null),
  ]);
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#0d2339", light: "#ffffff" } });
  const tourQr = tours ? await QRCode.toDataURL(tourUrl, { margin: 1, width: 360, color: { dark: "#0d2339", light: "#ffffff" } }) : null;
  const detail = Object.entries((p.detail || {}) as Record<string, string>).filter(([, v]) => v && typeof v === "string" && !v.startsWith("http"));
  const price = Number(p.price);
  const five = rates?.rates.find((r) => r.key === "conventional-5y");
  const pay = p.purpose === "Buy" && five ? regularPayment(price * 0.8, five.rate, 25, "Monthly") : null;
  const photos = p.photos;
  const rooms = photos.slice(1);
  const pages: React.ReactNode[] = [];

  pages.push(
    <section className="bp cover" key="cover" style={{ backgroundImage: photos[0] ? "url(" + JSON.stringify(photos[0]) + ")" : undefined }}>
      <div className="bp-cover-text">
        <div className="eyebrow">{p.purpose === "Rent" ? "For lease" : p.status === "Active" ? "For sale" : p.status}</div>
        <h1>{p.address}</h1>
        <div className="bp-sub">{p.city}{p.area ? " · " + p.area : ""}</div>
        <div className="bp-price">{money(price)}{p.purpose === "Rent" ? " / month" : ""}</div>
      </div>
    </section>,
  );
  pages.push(
    <section className="bp" key="overview">
      <div className="eyebrow">Overview</div>
      <h2>{p.title}</h2>
      <dl className="bp-facts">
        {[
          ["Bedrooms", p.beds],
          ["Bathrooms", p.baths],
          ["Interior", p.size ? p.size.toLocaleString("en-CA") + " ft²" : null],
          ["Type", p.type],
          ["Parking", p.parking || null],
          ["Garage", p.garage ? "Yes" : null],
          ["Basement", p.basement ? "Yes" : null],
          ["Age", p.age != null ? p.age + " years" : null],
          ["MLS®", p.mls],
        ]
          .filter(([, v]) => v != null && v !== "")
          .map(([k, v]) => (
            <div key={String(k)}>
              <dt>{k}</dt>
              <dd>{String(v)}</dd>
            </div>
          ))}
      </dl>
      {photos[1] && <img className="bp-wide" src={photos[1]} alt="" />}
    </section>,
  );
  if (p.description || detail.length)
    pages.push(
      <section className="bp" key="details">
        <div className="eyebrow">The details</div>
        <h2>About this home</h2>
        {p.description.split(/\n{2,}/).map((t, i) => (
          <p key={i}>{t}</p>
        ))}
        {detail.length > 0 && (
          <dl className="bp-facts">
            {detail.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>,
    );
  if (p.amenities.length)
    pages.push(
      <section className="bp" key="features">
        <div className="eyebrow">Features</div>
        <h2>Features you&apos;ll love</h2>
        <ul className="bp-list">
          {p.amenities.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        {photos[2] && <img className="bp-wide" src={photos[2]} alt="" />}
      </section>,
    );
  for (let i = 2; i < rooms.length; i += 4)
    pages.push(
      <section className="bp" key={"photos" + i}>
        <div className="eyebrow">Gallery</div>
        <div className="bp-grid">
          {rooms.slice(i, i + 4).map((src) => (
            <img key={src} src={src} alt="" />
          ))}
        </div>
      </section>,
    );
  if (plans.length)
    pages.push(
      ...plans.map((f) => (
        <section className="bp" key={f.id}>
          <div className="eyebrow">Floor plan</div>
          <h2>{f.level}</h2>
          <img className="bp-plan" src={f.imageUrl} alt={"Floor plan, " + f.level} />
          {f.areaSqft && <small>{f.areaSqft.toLocaleString("en-CA")} ft² · measurements approximate</small>}
        </section>
      )),
    );
  pages.push(
    <section className="bp" key="contact">
      <div className="eyebrow">Next steps</div>
      <h2>See it in person</h2>
      <div className="bp-qr">
        <figure>
          <img src={qr} alt={"QR code linking to " + url} />
          <figcaption>Listing, photos &amp; enquiries</figcaption>
        </figure>
        {tourQr && (
          <figure>
            <img src={tourQr} alt={"QR code linking to the virtual tour"} />
            <figcaption>Virtual tour</figcaption>
          </figure>
        )}
      </div>
      {pay && five && (
        <p>
          <b>Estimated payment:</b> {money(Math.round(pay))}/month with 20% down over 25 years at the Bank of Canada 5-year conventional posted rate of {five.rate}% (week of{" "}
          {five.observedOn}). The posted rate is a reference rate, not a mortgage offer. Your rate and payment will differ; ask your lender.
        </p>
      )}
      {p.agent && (
        <p>
          <b>{p.agent.name}</b>
          {p.agent.email ? " · " + p.agent.email : ""}
        </p>
      )}
      <p>
        <b>{b.advertisedName || b.tradingName}</b>
        {b.address ? <><br />{b.address}</> : null}
        {b.phone ? <><br />{b.phone}</> : null}
      </p>
      <small className="block">
        {p.attribution ? p.attribution + " " : ""}
        {p.listingBrokerage ? "Listing brokerage: " + p.listingBrokerage + ". " : ""}
        Information is believed accurate but not guaranteed and should be independently verified. Not intended to solicit buyers or sellers currently under contract with a brokerage.
      </small>
    </section>,
  );

  return (
    <div className="brochure-print">
      <div className="bp-toolbar no-print">
        <span>
          {pages.length} pages · A4 · use “Save as PDF” in the print dialog.
          {!b.legalName && " Brokerage registered name not yet configured."}
        </span>
        <PrintButton />
      </div>
      {p.demo && <div className="bp-demo no-print">Illustrative example — not a real listing. Do not distribute.</div>}
      {pages.map((page, i) => (
        <div className="bp-page" key={i}>
          {page}
          <footer className="bp-foot">
            <span>{b.advertisedName || b.tradingName}</span>
            <span>{p.demo ? "ILLUSTRATIVE EXAMPLE · " : ""}{i + 1} / {pages.length}</span>
          </footer>
        </div>
      ))}
    </div>
  );
}

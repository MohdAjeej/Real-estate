/**
 * The single source for broker and brokerage details (header, footer, pages,
 * brochures, metadata and structured data). Edit the defaults here, or override
 * the marked values with environment variables. Details that were not supplied
 * (RECO number, office coordinates) stay null: they are never invented.
 */
export function brand() {
  const e = (k: string) => (process.env[k] || "").trim();
  const legal = e("BROKERAGE_LEGAL_NAME") || "RE/MAX Gold Realty Inc.";
  const descriptor = e("BROKERAGE_DESCRIPTOR") || "Brokerage";
  const postal = { street: "2720 North Park Dr., Unit #20", city: "Brampton", region: "ON", code: "L6S 0E9", country: "CA" };
  const address = e("OFFICE_ADDRESS") || `${postal.street}, ${postal.city}, ${postal.region} ${postal.code}, Canada`;
  return {
    tradingName: e("BROKERAGE_TRADING_NAME") || "SUMAN Homes",
    legalName: legal,
    /** Registered name as shown to the public */
    advertisedName: `${legal}, ${descriptor}`,
    descriptor,
    recoRegistration: e("BROKERAGE_RECO_NUMBER") || null,
    address,
    /** Structured address, or null when OFFICE_ADDRESS overrides the default */
    postal: e("OFFICE_ADDRESS") ? null : postal,
    phone: e("OFFICE_PHONE") || "+1 905-456-1010",
    email: e("OFFICE_EMAIL") || "sumansumina@hotmail.com",
    website: e("AUTH_URL") || null,
    lat: Number(e("OFFICE_LAT")) || null,
    lng: Number(e("OFFICE_LNG")) || null,
    broker: "Suman Karki",
    designation: "Real Estate Broker",
    years: 15,
    mobile: e("BROKER_MOBILE") || "+1 647-988-4954",
    serviceArea: "Brampton, Ontario, Canada",
    tagline: "Prepare. Promote. Sell... For the Best Value.",
    promise: "You Can Expect Excellence in What We Do.",
    portrait: "/brand/suman-karki.webp",
    logo: "/brand/remax-gold.png",
    technologyPartner: "O2i - IRUS Software Corporation",
    directions: "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(address),
  };
}
export type Brand = ReturnType<typeof brand>;
export const tel = (phone: string) => "tel:" + phone.replace(/[^+\d]/g, "");
export function missingBrand() {
  const b = brand();
  return [
    !b.legalName && "BROKERAGE_LEGAL_NAME",
    !b.descriptor && "BROKERAGE_DESCRIPTOR",
    !b.address && "OFFICE_ADDRESS",
    !b.phone && "OFFICE_PHONE",
    !b.email && "OFFICE_EMAIL",
  ].filter(Boolean) as string[];
}

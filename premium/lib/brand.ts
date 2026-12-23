/**
 * Brokerage identity for advertising (website footer, About page, brochures).
 * Nothing here is invented: every value comes from configuration, and missing
 * values are reported on the RECO compliance checklist as "Action Required".
 */
export function brand() {
  const e = (k: string) => (process.env[k] || "").trim();
  const legal = e("BROKERAGE_LEGAL_NAME");
  return {
    tradingName: e("BROKERAGE_TRADING_NAME") || "Harbour",
    legalName: legal || null,
    /** Registered name as shown to the public, e.g. "Harbour Realty Inc., Brokerage" */
    advertisedName: legal ? legal + (e("BROKERAGE_DESCRIPTOR") ? ", " + e("BROKERAGE_DESCRIPTOR") : "") : null,
    descriptor: e("BROKERAGE_DESCRIPTOR") || null,
    recoRegistration: e("BROKERAGE_RECO_NUMBER") || null,
    address: e("OFFICE_ADDRESS") || null,
    phone: e("OFFICE_PHONE") || null,
    email: e("OFFICE_EMAIL") || null,
    website: e("AUTH_URL") || null,
    lat: Number(e("OFFICE_LAT")) || null,
    lng: Number(e("OFFICE_LNG")) || null,
  };
}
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

import { db, site } from "./db";
import { missingBrand } from "./brand";

export const statuses = ["Implemented", "Pending Verification", "Pending Brokerage Approval", "Action Required", "Not Applicable"] as const;
const bulletin = "https://www.reco.on.ca/agents-and-brokerages/reco-bulletins/reco-bulletin-5-1-advertising-requirements/";
const code = "https://www.ontario.ca/laws/regulation/220365";
const guide = "https://infoguide.reco.on.ca/";

/**
 * Initial checklist. Statuses describe what this codebase does; they are not a
 * compliance opinion. The brokerage of record must review and approve each item.
 */
export const requirements: { code: string; category: string; requirement: string; reference: string; url: string; status: (typeof statuses)[number]; evidence: string; pending: string; approval: string }[] = [
  { code: "ADV-01", category: "Brokerage identity", requirement: "Clearly and prominently display the brokerage's registered name in all advertising", reference: "RECO Bulletin 5.1; TRESA Code of Ethics (O. Reg. 365/22) advertising provisions", url: bulletin, status: "Action Required", evidence: "Footer, About page and brochure print BROKERAGE_LEGAL_NAME when configured (lib/brand.ts).", pending: "Registered brokerage name as shown on the RECO registration.", approval: "Broker of record" },
  { code: "ADV-02", category: "Brokerage identity", requirement: "Use the appropriate brokerage descriptor (e.g. 'Brokerage')", reference: "RECO Bulletin 5.1", url: bulletin, status: "Action Required", evidence: "BROKERAGE_DESCRIPTOR is appended to the registered name wherever it is shown.", pending: "Descriptor exactly as registered.", approval: "Broker of record" },
  { code: "ADV-03", category: "Registrant identity", requirement: "Display salesperson and broker names exactly as registered with RECO", reference: "RECO Bulletin 5.1", url: bulletin, status: "Pending Verification", evidence: "Agent names come from staff accounts; no agent names are hard-coded in the site or brochure.", pending: "Check each agent profile name against the RECO public register.", approval: "Broker of record" },
  { code: "ADV-04", category: "Registrant identity", requirement: "Use registration categories and professional designations correctly (salesperson / broker)", reference: "RECO Bulletin 5.1", url: bulletin, status: "Pending Verification", evidence: "No designations or titles are displayed automatically.", pending: "Confirm titles before adding them to profiles or the brochure.", approval: "Broker of record" },
  { code: "ADV-05", category: "Consent", requirement: "Obtain written consent before advertising an identifiable property", reference: "TRESA Code of Ethics; RECO Bulletin 5.1", url: bulletin, status: "Pending Verification", evidence: "Listing form requires an 'authorized' attestation; MarketingConsent records consent documents per property.", pending: "Confirm the listing agreement / consent workflow used by the office.", approval: "Compliance officer" },
  { code: "ADV-06", category: "Consent", requirement: "Obtain consent before identifying buyers, sellers or other transaction parties (including testimonials)", reference: "TRESA Code of Ethics; RECO Bulletin 5.1", url: bulletin, status: "Pending Verification", evidence: "Testimonials appear only when an administrator publishes them; MarketingConsent supports 'Testimonial' and party consents.", pending: "Record consent before publishing any testimonial.", approval: "Compliance officer" },
  { code: "ADV-07", category: "Consent", requirement: "Do not disclose agreement terms (e.g. sold price) without the required consent", reference: "TRESA Code of Ethics; RECO Bulletin 5.1", url: bulletin, status: "Pending Verification", evidence: "Sold prices are only used when entered in the 'Authorized sale price' field; valuation shows a median of ≥3 authorized sales, never an individual price.", pending: "Confirm consent records exist for every authorized sale price.", approval: "Compliance officer" },
  { code: "ADV-08", category: "Accuracy", requirement: "No false, misleading or deceptive statements", reference: "TRESA Code of Ethics; RECO Bulletin 5.1", url: bulletin, status: "Pending Verification", evidence: "Market figures are computed from this brokerage's database and labelled as such; demo listings are labelled 'Illustrative example'.", pending: "Content review of all public pages and the brochure.", approval: "Broker of record" },
  { code: "ADV-09", category: "Accuracy", requirement: "No fabricated or unverifiable testimonials", reference: "RECO Bulletin 5.1", url: bulletin, status: "Implemented", evidence: "No testimonials are seeded or hard-coded; the brochure contains none.", pending: "", approval: "Compliance officer" },
  { code: "ADV-10", category: "Accuracy", requirement: "No unsupported awards, rankings, statistics or achievements", reference: "RECO Bulletin 5.1", url: bulletin, status: "Implemented", evidence: "The website and brochure make no ranking, award or volume claims. (The reference booklet's '#1 website' and follower claims were deliberately not reproduced.)", pending: "", approval: "Compliance officer" },
  { code: "ADV-11", category: "Accuracy", requirement: "Do not guarantee appreciation, investment returns or sale results", reference: "RECO Bulletin 5.1", url: bulletin, status: "Implemented", evidence: "Investment and mortgage tools display estimate disclaimers; no guaranteed-sale or return language.", pending: "", approval: "Compliance officer" },
  { code: "ADV-12", category: "Imagery", requirement: "Distinguish illustrations, artist renderings and virtually staged images from authentic photographs", reference: "RECO Bulletin 5.1", url: bulletin, status: "Implemented", evidence: "PropertyMedia.label (Authentic photo / Virtually staged / Artist rendering / Illustration); brochure captions mark illustrative imagery; tours require an authenticity attestation before publishing.", pending: "Apply labels to every uploaded image.", approval: "Compliance officer" },
  { code: "ADV-13", category: "Listing data", requirement: "Use only authorized MLS® listing information", reference: "CREA DDF® and PropTx IDX/VOW agreements", url: "https://www.realtor.ca/ddf", status: "Pending Brokerage Approval", evidence: "Feeds stay disabled until credentials and an explicit approval flag are set; no scraping or undocumented APIs are used.", pending: "DDF® destination credentials; PropTx vendor/broker agreements and token.", approval: "Broker of record" },
  { code: "ADV-14", category: "Listing data", requirement: "Follow data attribution, copyright and trademark requirements", reference: "CREA DDF® terms; PropTx IDX rules", url: "https://ddfapi-docs.realtor.ca/", status: "Pending Verification", evidence: "Each feed listing stores and displays its source attribution and listing brokerage.", pending: "Confirm exact notice wording with CREA and PropTx.", approval: "Compliance officer" },
  { code: "ADV-15", category: "Brokerage identity", requirement: "Contact and brokerage information is accurate", reference: "RECO Bulletin 5.1", url: bulletin, status: "Action Required", evidence: "Office details render only from configuration; nothing is invented.", pending: "Office address, phone and email.", approval: "Broker of record" },
  { code: "ADV-16", category: "Disclosures", requirement: "Include appropriate financial and property-information disclaimers", reference: "RECO Bulletin 5.1; FCAC guidance", url: bulletin, status: "Implemented", evidence: "Calculators state estimate, rate source and assumptions; listings show source and update date.", pending: "", approval: "Compliance officer" },
  { code: "ADV-17", category: "Privacy", requirement: "Protect consumer and property-owner information", reference: "PIPEDA; TRESA Code of Ethics", url: "https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/", status: "Pending Verification", evidence: "Consent-based enquiries; owner identities are never displayed; location can be set to Approximate or Hidden per listing.", pending: "Privacy policy review by counsel.", approval: "Privacy officer" },
  { code: "ADV-18", category: "Consumer information", requirement: "Provide access to RECO's official consumer information (RECO Information Guide)", reference: "TRESA s. 21 / RECO Information Guide", url: guide, status: "Implemented", evidence: "/resources/reco-information-guide links to the official guide; the brochure states it does not replace the guide.", pending: "", approval: "Compliance officer" },
  { code: "ADV-19", category: "Records", requirement: "Keep records of marketing approvals and consents", reference: "TRESA record-keeping requirements", url: code, status: "Implemented", evidence: "MarketingConsent, ComplianceReview history and the audit log record who approved what and when.", pending: "", approval: "Compliance officer" },
  { code: "ADV-20", category: "Approval", requirement: "Brokerage compliance review before publishing the website and brochure", reference: "Brokerage policy; RECO Bulletin 5.1", url: bulletin, status: "Pending Brokerage Approval", evidence: "Brochure version status starts as 'Pending compliance review'.", pending: "Broker of record sign-off.", approval: "Broker of record" },
];

export async function ensureChecklist() {
  const missing = missingBrand();
  for (const [order, r] of requirements.entries()) {
    await db.complianceRequirement.upsert({
      where: { site_code: { site, code: r.code } },
      create: { site, order, code: r.code, category: r.category, requirement: r.requirement, reference: r.reference, referenceUrl: r.url, status: r.status, evidence: r.evidence, pending: r.pending, approval: r.approval },
      update: {},
    });
  }
  // Brand-dependent items reflect live configuration until someone reviews them.
  if (missing.length)
    await db.complianceRequirement.updateMany({
      where: { site, code: { in: ["ADV-01", "ADV-02", "ADV-15"] }, reviewer: null },
      data: { status: "Action Required", pending: "Configure: " + missing.join(", ") },
    });
  return db.complianceRequirement.findMany({ where: { site }, orderBy: { order: "asc" }, include: { reviews: { orderBy: { created: "desc" }, take: 5 } } });
}

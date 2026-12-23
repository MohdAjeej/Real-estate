# RECO compliance checklist

> **This is an implementation tracker, not a compliance opinion.** Neither the website nor the brochure has been reviewed or
> approved by RECO or by the brokerage's broker of record. Do not describe either as "RECO-approved" or "fully compliant" until
> every item below is **Implemented** or **Not Applicable** and the broker of record has signed off (ADV-20).

The live checklist, with review history, is in *Dashboard → Compliance* (`ComplianceRequirement` / `ComplianceReview`;
seeded by `lib/compliance.ts`). Statuses: Implemented · Pending Verification · Pending Brokerage Approval · Action Required · Not Applicable.

References:
RECO Bulletin 5.1, Advertising: <https://www.reco.on.ca/agents-and-brokerages/reco-bulletins/reco-bulletin-5-1-advertising-requirements/> ·
TRESA Code of Ethics, O. Reg. 365/22: <https://www.ontario.ca/laws/regulation/220365> ·
RECO Information Guide: <https://infoguide.reco.on.ca/>

| # | Requirement | Official reference | Status (2026-12-23) | Supporting evidence | Pending information | Required approval |
|---|---|---|---|---|---|---|
| ADV-01 | Registered brokerage name displayed clearly and prominently | Bulletin 5.1; Code of Ethics | **Action Required** | Footer, About, brochures render `BROKERAGE_LEGAL_NAME` (lib/brand.ts); brochure shows a marked "pending" field until set | Registered name exactly as on the RECO register | Broker of record |
| ADV-02 | Brokerage descriptor ("Brokerage") | Bulletin 5.1 | **Action Required** | `BROKERAGE_DESCRIPTOR` appended wherever the name appears | Descriptor as registered | Broker of record |
| ADV-03 | Salesperson/broker names as registered | Bulletin 5.1 | Pending Verification | No agent names hard-coded; names come from staff accounts | Check each profile against the RECO register | Broker of record |
| ADV-04 | Correct registration categories/designations | Bulletin 5.1 | Pending Verification | No titles or designations shown automatically | Confirm before adding titles | Broker of record |
| ADV-05 | Written consent before advertising a property | Code of Ethics; Bulletin 5.1 | Pending Verification | Listing "authorized" attestation; `MarketingConsent` records; tours require an authenticity/rights attestation before publishing | Confirm the office's consent workflow | Compliance officer |
| ADV-06 | Consent before identifying parties/testimonials | Code of Ethics; Bulletin 5.1 | Pending Verification | No testimonials seeded; consent type "Testimonial" available | Record consents before publishing any testimonial | Compliance officer |
| ADV-07 | No disclosure of agreement terms (e.g. sold price) without consent | Code of Ethics; Bulletin 5.1 | Pending Verification | Sold prices only from the "authorized sale price" field; Sell page map shows active listings only | Consent records for each authorized sale price | Compliance officer |
| ADV-08 | No false or misleading statements | Code of Ethics; Bulletin 5.1 | Pending Verification | Statistics computed from own database and labelled; demo listings labelled "Illustrative example" | Content review of all pages and the brochure | Broker of record |
| ADV-09 | No fabricated testimonials | Bulletin 5.1 | Implemented | None exist in site or brochure | — | Compliance officer |
| ADV-10 | No unsupported awards/rankings/statistics | Bulletin 5.1 | Implemented | None in site or brochure; reference booklet's "#1 website"/follower claims deliberately not reproduced | — | Compliance officer |
| ADV-11 | No guaranteed appreciation/returns | Bulletin 5.1 | Implemented | Investment/mortgage tools carry estimate disclaimers | — | Compliance officer |
| ADV-12 | Label renderings/virtual staging/illustrations | Bulletin 5.1 | Implemented | `PropertyMedia.label`; brochure captions "Illustrative photography… not a property listed for sale"; tour attestation | Label every uploaded image | Compliance officer |
| ADV-13 | Use only authorized MLS® data | CREA DDF® / PropTx agreements | Pending Brokerage Approval | Feeds disabled until credentials + approval flag; no scraping | DDF® destination; PropTx agreements | Broker of record |
| ADV-14 | Data attribution, copyright, trademarks | CREA / PropTx terms | Pending Verification | Source attribution + listing brokerage on every feed listing; MLS® trademark notice in brochure | Exact wording from CREA and PropTx | Compliance officer |
| ADV-15 | Accurate contact and brokerage information | Bulletin 5.1 | **Action Required** | Rendered only from configuration (`OFFICE_*`) | Office address, phone, email | Broker of record |
| ADV-16 | Financial/property-information disclaimers | Bulletin 5.1; FCAC | Implemented | Calculator: rate source, observation date, "reference rate, not an offer", estimate notice; listings show source | — | Compliance officer |
| ADV-17 | Protect consumer/owner information | PIPEDA; Code of Ethics | Pending Verification | Consent-based enquiries; owners never shown; per-listing Exact/Approximate/Hidden location; calculator logs store no personal data (income rounded) | Privacy policy review | Privacy officer |
| ADV-18 | Access to the RECO Information Guide | TRESA / RECO | Implemented | `/resources/reco-information-guide` linked in menu, footer, brochure p. 22 | — | Compliance officer |
| ADV-19 | Records of marketing approvals and consents | TRESA record keeping | Implemented | `MarketingConsent`, `ComplianceReview`, audit log | — | Compliance officer |
| ADV-20 | Brokerage review before publishing site and brochure | Brokerage policy; Bulletin 5.1 | Pending Brokerage Approval | Brochure version status "Pending compliance review"; every brochure page marked DRAFT until brand details are set | Broker of record sign-off | Broker of record |

Summary: 7 Implemented · 8 Pending Verification · 2 Pending Brokerage Approval · 3 Action Required.

## Clearing the "Action Required" items

1. Set in the server environment: `BROKERAGE_LEGAL_NAME`, `BROKERAGE_DESCRIPTOR`, `BROKERAGE_RECO_NUMBER` (internal),
   `OFFICE_ADDRESS`, `OFFICE_PHONE`, `OFFICE_EMAIL`, `OFFICE_LAT`, `OFFICE_LNG`, and `BROCHURE_BASE_URL` (the public site URL).
2. Rebuild the brochure: `npm run brochure`. The DRAFT marks and pending fields disappear once the values are set.
3. Upload it as a new version in *Dashboard → Brochures*. After review, an administrator selects **Record approval**.
4. Record reviews in *Dashboard → Compliance*.

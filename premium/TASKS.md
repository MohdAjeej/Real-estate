# Tasks: maps, live data, virtual tours, brochure, mortgage tools

Updated 2026-12-23. Prepared for Abhinav's final review and fine-tuning.

## Verification run

| Check | Result |
|---|---|
| `npm run typecheck` | Pass after the interactive map changes |
| `npm run lint` | Pass after the interactive map changes |
| `npm test` | 41 pass · 0 fail · 2 skipped (opt-in DB and HTTP tests, run separately below) |
| `TEST_ORIGIN=… npx tsx --test tests/api.test.ts` (existing HTTP test) | Pass against the restarted dev server on port 3000 (server `AUTH_URL` must equal `TEST_ORIGIN`) |
| `RUN_DB_TESTS=1 npx tsx --test tests/feed-sync.db.test.ts` | Pass: simulated DDF® insert → price change → removal → no-op resync |
| `next build --webpack` | Pass (all routes compiled, 2026-12-23) |
| HTTP smoke test on a production build (port 3100) | All new pages 200; public APIs 200; admin APIs 401 when signed out |
| UI refinement | Map fallback, mobile filter layout, responsive brochure controls, and shared loading/error states polished; map and error states visually reviewed |
| FCAC comparison | See MORTGAGE_CALCULATION_VERIFICATION.md (13 cases; P-Y not verified). Default convention is now `fcac` |
| Migration 002 | Applied with `prisma migrate deploy`; additive only; 12 properties and 2 users intact; backup taken first |
| Brochure | 24 pages web (210 × 297, 3.9 MB) + 24 pages print (216 × 303, 19.1 MB) verified by `scripts/brochure/pages.py`; every print photo ≥ 303 DPI |
| Dev server | Restarted on 2026-12-23 after `npx prisma generate`; new endpoints now work on port 3000 |

## Completed

**Database.** Migration `002_maps_feeds_tours_brochures_mortgage_compliance`: 20 new tables plus 7 nullable columns on Property
(source key, listing key, attribution, listing brokerage/agent, tour URL). Nothing dropped or altered. The optional PostGIS
script `prisma/optional/postgis.sql` adds generated geography points and a GiST index. The current database lacks PostGIS, so
map search detects that and uses indexed lat/lng bounds with database grid aggregation until the script is applied.

**Maps.** `/properties/map` uses `@vis.gl/react-google-maps`, `@googlemaps/markerclusterer` and Terra Draw with Brampton as the
initial view. It has split, map and list views; Buy/Rent, type, min/max price, beds, baths, ft², parking, status, open house,
new listing and sort filters; search across city, neighbourhood, address and MLS text; debounced, abortable viewport requests;
exact totals, 24-row pagination and URL-synced bounds, zoom and filters. MarkerClusterer handles small viewports; large viewports
return PostgreSQL-aggregated cluster counts (PostGIS `ST_ClusterDBSCAN` when available, SQL grid counts otherwise). Polygon
queries use PostGIS `ST_Covers` when installed. Redis caches map responses for 20 seconds. Selecting any marker loads its
filtered detail preview, including listings outside the current card page. Approximate locations stay rounded in marker and
preview data. Satellite, Street View, zoom and full-screen controls remain available; nearby schools, hospitals, transit, parks, groceries and pharmacies (Places API New); full-screen mobile layout;
shareable URLs. Maps are also on Home, Results, Buy, Rent, Sell (active competition), Communities (municipality layer),
Community detail (boundary + amenities + listings), Property detail (permitted location, Street View, amenities) and About
(office, from configuration). Only authorized, non-demo coordinates are plotted. Default view is Brampton and the GTA.
Without a key, a clear "map unavailable" state is shown and list search still works.

**Data integrations.** `lib/feeds.ts` covers the registry, DDF® OAuth and replication, PropTx keyset replication, brokerage JSON, CSV import,
normalization, dedup, geocoding, removal, logs, health and attribution, with a "View on REALTOR.ca" back-link on DDF® listings. The old `syncFeed` delegates to it. The worker syncs hourly
(when approved) and refreshes rates every 6 hours. Admin: *Dashboard → Data Sources*.

**Virtual tours.** `/properties/[slug]/virtual-tour` supports YouTube/Shorts (portrait aware), Matterport, MP4, drone and cinematic
video, spherical WebGL 360° viewer (drag, pinch/scroll zoom, keyboard; CSS fallback), room navigation (only rooms with media), floor-plan hotspots, info overlay, full screen, share,
listing photos, and viewing/agent/brochure actions. Admin: *Dashboard → Virtual Tours* (create, edit, upload, publish/unpublish,
delete; authenticity attestation required before publishing). Uploads are checked by magic bytes and size.

**Brochure.** 24-page company brochure (web, print and editable source); `/brochure` viewer (cover, page images,
zoom, booklet spreads with page-turn, thumbnails, full screen, keyboard navigation, download, print edition, print, share,
consultation form); property brochure generator; download/view/share tracking; admin versions, publish, approval.
See BROCHURE_NOTES.md.

**Mortgage.** Bank of Canada Valet sync (posted 1/3/5-year and prime, never the policy rate) with history; rate panel above the
calculators showing rate, term, source, observation week, last sync, automatic or manual, series ID and official link. The calculator
accepts price, down payment in $ or %, rate (default 5-year posted, editable), fixed/variable, term, amortization, all six frequencies,
CMHC insurance (override allowed), property tax, home insurance, condo fees, heating and extra payments (each payment / annual / one-time).
It outputs payment, principal, down payment, insurance + PST, term interest and balance, total interest and cost, payoff, interest
saved, monthly housing costs, a principal-vs-interest chart and the amortization table. Also affordability (stress test,
GDS/TDS), closing costs (Ontario and Toronto LTT, rebates) and rate comparison. Parameters are date-versioned in the database and
editable by admins. Anonymous usage reports. Admin: *Dashboard → Mortgage*.

**Compliance.** `/resources/reco-information-guide`; 20-item checklist with review history and consents (*Dashboard → Compliance*);
brokerage identity from configuration only (`lib/brand.ts`); integration health (*Dashboard → Health*).

**Documents.** PROPERTY_DATA_SOURCES.md · RECO_COMPLIANCE_CHECKLIST.md · MORTGAGE_CALCULATION_VERIFICATION.md ·
BROCHURE_NOTES.md · PHOTOS.md (restored from the project repository) · `.env.example` (new keys).

## Pending: needs credentials or approvals (blockers)

| Item | What is needed | Where it goes |
|---|---|---|
| Google Maps | Browser key (HTTP-referrer restricted) with Maps JS, Places (New) and Geocoding enabled; optional vector map ID; server key | `NEXT_PUBLIC_MAPS_KEY`, `NEXT_PUBLIC_MAPS_MAP_ID`, `GOOGLE_MAPS_SERVER_KEY` (browser key is baked in at build time, so rebuild) |
| PostGIS | Run the optional generated-geometry and GiST-index script against PostgreSQL with a role that can create the extension | `psql "$DATABASE_URL" -f prisma/optional/postgis.sql`; indexed bounds and SQL grid clustering remain available if it is not applied |
| CREA DDF® | Destination + client ID/secret, broker-of-record approval | `DDF_CLIENT_ID`, `DDF_CLIENT_SECRET`, `DDF_APPROVED=yes` |
| PropTx IDX | Vendor + broker agreements, token, IDX display rules | `PROPTX_IDX_TOKEN`, `PROPTX_IDX_APPROVED=yes` |
| PropTx VOW | Only if a VOW agreement is signed | `PROPTX_VOW_*` |
| Brokerage identity | Registered name, descriptor, RECO number, office address/phone/email/coordinates | `BROKERAGE_*`, `OFFICE_*` |
| Brochure QR target | Public site URL | `BROCHURE_BASE_URL`, then `npm run brochure` |
| Brokerage photography (optional) | The brochure now uses full-resolution Unsplash photos (≥ 300 DPI). Replace them only if the brokerage wants its own | `public/photos/print` and `web`, then `npm run brochure` |
| Compliance sign-off | Broker of record review (ADV-20) and the 3 "Action Required" items | Dashboard → Compliance |
| LTT verification | Confirm Ontario and Toronto tiers and refunds on the official sites | Dashboard → Mortgage → Calculator settings → Mark verified |
| CMHC caveats | Confirm 30-year surcharge and the $1.5M cap | Same |

## Pending: development follow-ups

Done on 2026-12-23: dev server restarted; FCAC set as the default convention; location-display editor; REALTOR.ca back-link; WebGL 360° viewer; full-resolution print photos.


* `npm run seed` (or the first dashboard visit) creates the source registry, checklist, parameters and brochure records.
* Confirm the DDF® Media sub-field names, `ListOfficeName` and `ListingURL` against a live payload.
* Annual-prepayment timing parity with FCAC (P-Y, $48.92): 96 timing variants tried without a match; shown as an estimate.
* Old text brochure endpoint (`/api/v1/brochure?id=`) kept as "Text summary" (existing functionality); remove it if no longer wanted.

## Not done, by design

* No scraping of REALTOR.ca or use of undocumented APIs.
* No fake coordinates, random markers, invented statistics, testimonials or awards.
* The reference booklet's content and branding are not reused (another brokerage's listing booklet).
* The reference YouTube Short (48 Leadenhall Rd, Brampton, by SkySight.ca / CD Partners) is a third-party listing video. It was used only to confirm portrait Shorts playback and is not attached to any listing.
* No interest rate is hard-coded as live; the policy rate is never used.

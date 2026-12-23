# Property data sources

Every external source is **disabled until its credentials and a written-approval flag are both configured**. The site never
labels a source "Connected" until a sync has actually succeeded. No source is scraped and no undocumented API is used.
Demonstration listings (`demo = true`) are always labelled "Illustrative example", are excluded from map search, location
APIs, sitemaps and tours, and are never presented as MLS® listings.

Status as of 2026-12-23: **no external listing source is connected.** CSV import and manual entry are available.

| Key | Source | Role | Status | Credentials (env) | Approval flag |
|---|---|---|---|---|---|
| `crea-ddf` | CREA DDF® (REALTOR.ca Data Distribution Facility) | Primary | Not configured | `DDF_CLIENT_ID`, `DDF_CLIENT_SECRET` | `DDF_APPROVED=yes` |
| `proptx-idx` | PropTx (TRREB) IDX via RESO Web API (AMPRE) | Secondary | Not configured | `PROPTX_IDX_TOKEN` | `PROPTX_IDX_APPROVED=yes` |
| `proptx-vow` | PropTx VOW | Only with a separate VOW agreement | Not configured | `PROPTX_VOW_TOKEN` | `PROPTX_VOW_APPROVED=yes` |
| `brokerage-json` | Brokerage's own HTTPS JSON feed (existing) | Own listings | Not configured | `LISTING_FEED` (+ `FEED_TOKEN`) | `FEED_APPROVED=yes` |
| `csv` | CSV / spreadsheet import | Fallback | Available | — | Per-row `authorized=true` |
| `manual` | Dashboard → Properties | Fallback | Available | — | Publication-rights confirmation |

## 1. CREA DDF® (primary)

* **Provider:** The Canadian Real Estate Association. Overview: <https://www.realtor.ca/ddf> · API docs: <https://ddfapi-docs.realtor.ca/>
* **Access requirements:** brokerage or member registration in the DDF® portal; create a *Destination* for this website; choose the feed type: **Member Website Feed** (*My Listings* or *All Offices* of the brokerage) or **National Shared Pool** (listings of participating members, under CREA's terms). Requires a registered member of a CREA board/association.
* **Brokerage authorization:** the broker of record must approve the destination and accept CREA's DDF® Terms of Use.
* **Pricing:** none from CREA for the feed as of our review. Confirm in the portal.
* **Authentication:** OAuth 2 client credentials at `POST https://identity.crea.ca/connect/token` with scope `DDFApi_Read`; token valid 3,600 s (non-sliding), cached by `lib/feeds.ts`. TLS 1.2+.
* **API:** RESO Web API / OData at `https://ddfapi.realtor.ca/odata/v1/` (`Property`, `Member`, `Office`, `OpenHouse`, `Destination`). Page size 20 by default, maximum 100, follow `@odata.nextLink`.
* **Sync method** (implemented in `pullDdf`):
  1. `Property/PropertyReplication()`: the master list of `ListingKey` + `ModificationTimestamp`. Listings missing from it **must be removed**; the engine soft-deletes them and purges their photos, remarks, coordinates and media.
  2. Keys whose `ModificationTimestamp` is newer than the stored value are fetched with `Property('key')` (cap 2,000 per run).
  3. Normalize → validate → dedupe → upsert, as in the pipeline below.
* **Fields mapped:** ListingKey, ListingId (MLS® number), ListPrice / LeaseAmount, StandardStatus, PropertySubType, StructureType, BedroomsTotal, BathroomsTotalInteger, BathroomsPartial, LivingArea, ParkingTotal, Latitude, Longitude, UnparsedAddress, City, CityRegion / SubdivisionName, PostalCode, PublicRemarks, Media (MediaURL, Order), ListOfficeName / ListOfficeKey, ListAgentKey, ModificationTimestamp, PhotosChangeTimestamp, ListingURL. *Unconfirmed in the public docs:* the Media sub-field names, `VirtualTourURLUnbranded` and `ListOfficeName`. Verify against a live payload during onboarding.
* **Display and attribution:** "Listing data © The Canadian Real Estate Association (CREA). The trademarks REALTOR®, REALTORS® and the REALTOR® logo, and MLS®, Multiple Listing Service® and associated logos, are controlled by CREA." The listing brokerage is shown on every card, map preview, property page and property brochure. Where `ListingURL` is supplied, it should link back to REALTOR.ca as CREA's terms require (**pending**: add the link once real payloads are available).
* **Pending approvals:** DDF® destination and credentials; confirmation of the feed type; CREA display-rules review.

## 2. PropTx IDX (secondary)

* **Provider:** PropTx Innovations (TRREB's technology subsidiary), RESO Web API delivered through AMPRE. Docs: <https://developer.ampre.ca/docs/getting-started> · signup <https://syndication.ampre.ca/>
* **Access requirements:** technology-vendor agreement with PropTx plus a broker (data-licence) agreement signed by the brokerage; the brokerage must be a TRREB member. proptx.ca and its IDX page refused automated access during this review, so **the IDX display rules are not yet in hand**. Request them as part of the agreement.
* **Pricing:** set by PropTx under the vendor agreement (not published).
* **Authentication:** bearer token issued after approval.
* **API:** `https://query.ampre.ca/odata/`. Rate limit 60,000 requests/minute; HTTP 429 carries `X-Rate-Limit-Retry-After-Seconds`, which `fetchRetry` honours. `$top` default 100, max 10,000; `$skip` max 100,000.
* **Sync method** (`pullProptx`): keyset replication ordered by `ModificationTimestamp,ListingKey` with filter `ModificationTimestamp gt T or (ModificationTimestamp eq T and ListingKey gt K)`. The cursor is stored as `"T|K"` in `PropertyFeed.cursor`. Media changes are tracked through `MediaChangeTimestamp`.
* **Display and attribution:** per the PropTx IDX rules (pending). The listing brokerage is shown on every listing.
* **Pending approvals:** vendor agreement, broker agreement, token, IDX display rules.

## 3. PropTx VOW

Implemented only as a configuration slot. VOW data may be shown **only to registered, signed-in clients** under a VOW agreement.
**Do not enable** until the VOW agreement exists and the sign-in gate has been reviewed against PropTx's VOW rules
(registration terms, record keeping and session limits). The `proptx-vow` source is disabled by default.

## 4. Brokerage JSON feed (existing)

The original `LISTING_FEED` integration (schema `listing` in `lib/rules.ts`) now runs through the same engine. That gives it
logging, retries, price and status change detection, and deduplication. The hourly worker runs it when `FEED_APPROVED=yes`.

## 5. CSV / spreadsheet import (fallback)

*Dashboard → Data Sources → CSV import.* Up to 500 rows per file. Columns: reference, title, address, city, area, postal, mls, type, purpose,
status, price, beds, baths, size, parking, photos, description, lat, lng, virtual_tour, listing_brokerage, authorized. Each row must carry `authorized=true`, confirming the brokerage may advertise it; other rows are
rejected and reported. Excel files: save as CSV first.

## 6. Manual entry

Dashboard → Properties (existing), with the publication-rights confirmation.

## Pipeline (all sources)

```
fetch (retry ×3, 429/5xx backoff, no redirects)
 → Zod validation (normalizeReso / normalizeBrokerage / csvRow)
 → normalization (type, purpose, status, baths, postal code, HTTPS-only media)
 → de-duplication (in batch; across sources by MLS® number; by source + ListingKey)
 → geocoding only when coordinates are missing AND Google returns ROOFTOP/RANGE_INTERPOLATED precision
 → upsert Property (+ PriceHistory on price change, PropertyCoordinates, PropertyMedia)
 → removal of listings no longer in the source
 → PropertySyncLog (fetched, new, changed, price changes, status changes, removed, duplicates, failed, errors)
 → PropertyDataSource.lastSyncAt / lastSuccessAt / lastError / status
 → REST (/api/v1/properties/map, /search, /nearby, /[id]/location) → map and UI
```

Scheduling: `worker.ts` runs `syncAll` hourly when any approval flag is set and refreshes Bank of Canada rates every 6 hours.
Manual runs: *Dashboard → Data Sources → Sync now*. A database test runs the full pipeline against a simulated DDF® provider:
`RUN_DB_TESTS=1 npx tsx --test tests/feed-sync.db.test.ts`.

## Other data sources

| Source | Use | Status |
|---|---|---|
| Bank of Canada Valet API: V80691333/4/5 (1/3/5-yr conventional posted), V80691311 (prime) | Reference rates above the calculators | **Connected**; last observation 2026-12-16; no key required |
| CMHC premium schedule | Mortgage insurance | Parameters stored, table verified 2026-12-23 |
| Ontario / Toronto land transfer tax | Closing costs | Parameters stored, **pending verification** |
| Google Maps JavaScript, Places (New), Geocoding | Maps, amenities, geocoding | **Keys not configured** |
| Statistics Canada, CMHC housing data, Toronto/Brampton open data, TRREB market reports | Market insights | Not integrated. Add only with licence-compliant attribution. TRREB statistics are member-restricted. |

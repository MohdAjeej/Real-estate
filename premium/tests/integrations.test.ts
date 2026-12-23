import test from "node:test";
import assert from "node:assert/strict";
import { normalizeReso, configuration } from "../lib/feeds";
import { inside, parsePolygon, parseBounds, distanceKm } from "../lib/geo";
import { parseObservations } from "../lib/rates";
import { embedUrl, youtubeId, matterportId, tourInput } from "../lib/tours";

const reso = {
  ListingKey: "27000001",
  ListingId: "W1234567",
  ListPrice: 1049000,
  StandardStatus: "Active",
  PropertySubType: "Single Family",
  StructureType: ["House"],
  BedroomsTotal: 4,
  BathroomsTotalInteger: 3,
  BathroomsPartial: 1,
  Latitude: 43.7315,
  Longitude: -79.7624,
  UnparsedAddress: "1 Example Street",
  City: "Brampton",
  PostalCode: "l6v 1a1",
  PublicRemarks: "Remarks supplied by the listing brokerage.",
  LivingArea: 2100,
  ParkingTotal: 2,
  ListOfficeName: "Listing Office Ltd., Brokerage",
  ModificationTimestamp: "2026-12-20T10:00:00Z",
  Media: [
    { MediaURL: "https://cdn.example.ca/2.jpg", Order: 2 },
    { MediaURL: "https://cdn.example.ca/1.jpg", Order: 1 },
    { MediaURL: "http://insecure.example.ca/3.jpg", Order: 3 },
    { MediaURL: "https://cdn.example.ca/4.jpg", Order: 4, MediaStatus: "Deleted" },
  ],
};

test("RESO listing normalization (DDF / PropTx)", () => {
  const n = normalizeReso(reso, "crea-ddf");
  assert.equal(n.sourceListingKey, "27000001");
  assert.equal(n.mls, "W1234567");
  assert.equal(n.type, "Detached");
  assert.equal(n.purpose, "Buy");
  assert.equal(n.status, "Active");
  assert.equal(n.baths, 3.5);
  assert.equal(n.postal, "L6V 1A1");
  assert.deepEqual(n.photos, ["https://cdn.example.ca/1.jpg", "https://cdn.example.ca/2.jpg"]);
  assert.equal(n.listingBrokerage, "Listing Office Ltd., Brokerage");
  assert.match(n.attribution, /Canadian Real Estate Association/);
  const rent = normalizeReso({ ...reso, ListPrice: null, LeaseAmount: 3200, PropertySubType: "Apartment" }, "crea-ddf");
  assert.equal(rent.purpose, "Rent");
  assert.equal(rent.type, "Condo");
  assert.equal(normalizeReso({ ...reso, StandardStatus: "Closed" }, "crea-ddf").status, "Sold");
  assert.throws(() => normalizeReso({ ...reso, ListingKey: "" }, "crea-ddf"));
  assert.throws(() => normalizeReso({ ...reso, ListPrice: 0 }, "crea-ddf"));
  // Zero coordinates are treated as missing, never plotted.
  assert.equal(normalizeReso({ ...reso, Latitude: 0, Longitude: 0 }, "crea-ddf").lat, null);
});

test("integrations stay disabled without credentials and approval", () => {
  const saved = { ...process.env };
  delete process.env.DDF_CLIENT_ID;
  delete process.env.DDF_CLIENT_SECRET;
  assert.equal(configuration("crea-ddf").ready, false);
  process.env.DDF_CLIENT_ID = "x";
  process.env.DDF_CLIENT_SECRET = "y";
  process.env.DDF_APPROVED = "no";
  assert.equal(configuration("crea-ddf").ready, false);
  process.env.DDF_APPROVED = "yes";
  assert.equal(configuration("crea-ddf").ready, true);
  process.env = saved;
});

test("map geometry", () => {
  const poly = parsePolygon("43.80,-79.90;43.80,-79.60;43.60,-79.60;43.60,-79.90")!;
  assert.equal(poly.length, 4);
  assert.equal(inside({ lat: 43.7315, lng: -79.7624 }, poly), true);
  assert.equal(inside({ lat: 43.6532, lng: -79.3832 }, poly), false);
  assert.equal(parsePolygon("1,2;3,4"), null);
  assert.equal(parseBounds({ north: "1", south: "2", east: "0", west: "0" }), null);
  assert.ok(Math.abs(distanceKm({ lat: 43.7315, lng: -79.7624 }, { lat: 43.6532, lng: -79.3832 }) - 31.8) < 1);
});

test("Bank of Canada Valet parsing", () => {
  const rows = parseObservations("V80691335", {
    seriesDetail: { V80691335: { label: "Conventional mortgage, 5-year" } },
    observations: [
      { d: "2026-12-16", V80691335: { v: "6.19" } },
      { d: "2026-12-09", V80691335: { v: "" } },
      { d: "2026-12-02" },
    ],
  });
  assert.deepEqual(rows, [{ observedOn: "2026-12-16", rate: 6.19 }]);
  assert.throws(() => parseObservations("X", { observations: "bad" }));
});

test("virtual tour links and publishing rules", () => {
  assert.equal(youtubeId("https://youtube.com/shorts/KGxhiX9Illw?si=abc"), "KGxhiX9Illw");
  assert.equal(youtubeId("https://youtu.be/KGxhiX9Illw"), "KGxhiX9Illw");
  assert.equal(youtubeId("https://www.youtube.com/watch?v=KGxhiX9Illw"), "KGxhiX9Illw");
  assert.equal(youtubeId("https://evil.example/watch?v=KGxhiX9Illw"), null);
  assert.match(embedUrl("YouTube", "https://youtube.com/shorts/KGxhiX9Illw")!, /^https:\/\/www\.youtube-nocookie\.com\/embed\/KGxhiX9Illw/);
  assert.equal(matterportId("https://my.matterport.com/show/?m=SxQL3iGyoDo"), "SxQL3iGyoDo");
  const base = { propertyId: crypto.randomUUID(), title: "Walkthrough", kind: "YouTube", url: "https://youtu.be/KGxhiX9Illw" };
  assert.equal(tourInput.safeParse({ ...base, published: true }).success, false, "publishing requires authorization");
  assert.equal(tourInput.safeParse({ ...base, published: true, authorized: true }).success, true);
  assert.equal(tourInput.safeParse({ ...base, url: "https://example.com/video" }).success, false);
  assert.equal(tourInput.safeParse({ ...base, rooms: [{ name: "Throne room" }] }).success, false);
});

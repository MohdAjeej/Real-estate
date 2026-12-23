import test from "node:test";
import assert from "node:assert/strict";
import { gridClusters } from "../lib/mapsearch";

const homes = [
  { id: "one", slug: "one", lat: 43.700, lng: -79.700, price: 700000, purpose: "Buy", status: "Active" },
  { id: "two", slug: "two", lat: 43.705, lng: -79.705, price: 800000, purpose: "Buy", status: "Active" },
  { id: "three", slug: "three", lat: 45.000, lng: -79.700, price: 900000, purpose: "Buy", status: "Active" },
];

test("server grid clusters preserve the true property count", () => {
  const markers = gridClusters(homes, new Set(), 10, 43.7);
  assert.equal(markers.reduce((sum, marker) => sum + marker.count, 0), homes.length);
  assert.deepEqual(markers.map((marker) => marker.count).sort(), [1, 2]);
  const cluster = markers.find((marker) => marker.count === 2);
  assert.ok(cluster);
  assert.equal(cluster.price, null);
  assert.equal(cluster.slug, null);
});

test("server clusters round centres when an approximate listing is included", () => {
  const markers = gridClusters(homes, new Set(["one"]), 10, 43.7);
  const approximateCluster = markers.find((marker) => marker.count === 2);
  assert.ok(approximateCluster);
  assert.equal(approximateCluster.approximate, true);
  assert.equal(approximateCluster.lat, Math.round(approximateCluster.lat * 100) / 100);
  assert.equal(approximateCluster.lng, Math.round(approximateCluster.lng * 100) / 100);
});

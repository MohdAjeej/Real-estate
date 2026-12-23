-- Optional PostGIS acceleration for map queries.
-- Requires a PostgreSQL image with PostGIS (e.g. postgis/postgis:17-3.5) and a
-- role allowed to create extensions. The application works without it: map
-- queries use the btree index on ("site","lat","lng") and bounding boxes.
-- Run once:  psql "$DATABASE_URL" -f prisma/optional/postgis.sql
CREATE EXTENSION IF NOT EXISTS postgis;
ALTER TABLE "Property"
  ADD COLUMN IF NOT EXISTS "geom" geography(Point, 4326)
  GENERATED ALWAYS AS (
    CASE WHEN "lat" IS NULL OR "lng" IS NULL THEN NULL
    ELSE ST_SetSRID(ST_MakePoint("lng", "lat"), 4326)::geography END
  ) STORED;
CREATE INDEX IF NOT EXISTS "Property_geom_gist" ON "Property" USING GIST ("geom");
-- Example radius query (5 km):
-- SELECT id FROM "Property" WHERE ST_DWithin(geom, ST_MakePoint(-79.7599, 43.7315)::geography, 5000);

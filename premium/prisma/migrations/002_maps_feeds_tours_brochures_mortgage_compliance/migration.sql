-- Migration 002: additive only. Adds nullable Property columns and new tables.
-- No existing column, row or index is changed or removed.
-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "attribution" TEXT,
ADD COLUMN     "listingAgent" TEXT,
ADD COLUMN     "listingBrokerage" TEXT,
ADD COLUMN     "sourceKey" TEXT,
ADD COLUMN     "sourceListingKey" TEXT,
ADD COLUMN     "sourceUpdated" TIMESTAMP(3),
ADD COLUMN     "virtualTourUrl" TEXT;

-- CreateTable
CREATE TABLE "PropertyDataSource" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "website" TEXT,
    "docsUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Not configured',
    "authorized" BOOLEAN NOT NULL DEFAULT false,
    "attribution" TEXT NOT NULL DEFAULT '',
    "config" JSONB NOT NULL DEFAULT '{}',
    "lastSyncAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastError" TEXT,

    CONSTRAINT "PropertyDataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyFeed" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "sourceId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "resource" TEXT NOT NULL DEFAULT 'Property',
    "purpose" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "intervalMinutes" INTEGER NOT NULL DEFAULT 60,
    "cursor" TEXT,
    "lastRunAt" TIMESTAMP(3),

    CONSTRAINT "PropertyFeed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertySyncLog" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "site" TEXT NOT NULL,
    "sourceId" UUID NOT NULL,
    "feedId" UUID,
    "trigger" TEXT NOT NULL DEFAULT 'Manual',
    "status" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL DEFAULT 1,
    "finished" TIMESTAMP(3),
    "fetched" INTEGER NOT NULL DEFAULT 0,
    "inserted" INTEGER NOT NULL DEFAULT 0,
    "changed" INTEGER NOT NULL DEFAULT 0,
    "priceChanges" INTEGER NOT NULL DEFAULT 0,
    "statusChanges" INTEGER NOT NULL DEFAULT 0,
    "removed" INTEGER NOT NULL DEFAULT 0,
    "duplicates" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT NOT NULL DEFAULT '',
    "errors" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "PropertySyncLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyLocation" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "propertyId" UUID NOT NULL,
    "formattedAddress" TEXT,
    "neighbourhood" TEXT,
    "community" TEXT,
    "municipality" TEXT,
    "province" TEXT NOT NULL DEFAULT 'ON',
    "postalCode" TEXT,
    "placeId" TEXT,
    "display" TEXT NOT NULL DEFAULT 'Exact',
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "PropertyLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyCoordinates" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "propertyId" UUID NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "accuracy" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "geocodedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PropertyCoordinates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyMedia" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "propertyId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "room" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL DEFAULT 'Authentic photo',
    "source" TEXT NOT NULL DEFAULT 'Brokerage',
    "authorized" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PropertyMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyVirtualTour" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "propertyId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "kind" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "thumbnail" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "authorized" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT,

    CONSTRAINT "PropertyVirtualTour_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VirtualTourRoom" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "tourId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "startSeconds" INTEGER,
    "mediaUrl" TEXT,
    "floorPlanId" UUID,
    "planX" DOUBLE PRECISION,
    "planY" DOUBLE PRECISION,

    CONSTRAINT "VirtualTourRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PanoramaImage" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "tourId" UUID NOT NULL,
    "roomId" UUID,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "initialYaw" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PanoramaImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FloorPlan" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "tourId" UUID NOT NULL,
    "level" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL,
    "areaSqft" INTEGER,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FloorPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brochure" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "kind" TEXT NOT NULL DEFAULT 'Company',
    "propertyId" UUID,
    "coverUrl" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Brochure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrochureVersion" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "brochureId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "webUrl" TEXT NOT NULL,
    "printUrl" TEXT,
    "sourceUrl" TEXT,
    "pageImages" TEXT[],
    "pages" INTEGER NOT NULL,
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,

    CONSTRAINT "BrochureVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrochureDownload" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "brochureId" UUID NOT NULL,
    "versionId" UUID,
    "variant" TEXT NOT NULL,
    "referrer" TEXT,
    "visitor" TEXT,

    CONSTRAINT "BrochureDownload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MortgageRate" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "seriesId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "termYears" DOUBLE PRECISION,
    "rate" DECIMAL(6,3) NOT NULL,
    "observedOn" DATE NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'Bank of Canada',
    "sourceUrl" TEXT NOT NULL,
    "manual" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "MortgageRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MortgageRateHistory" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seriesId" TEXT NOT NULL,
    "rate" DECIMAL(6,3) NOT NULL,
    "observedOn" DATE NOT NULL,

    CONSTRAINT "MortgageRateHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MortgageCalculation" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "site" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'Payment',
    "rateSource" TEXT NOT NULL,
    "price" DECIMAL(14,2),
    "rate" DECIMAL(6,3),
    "frequency" TEXT,
    "inputs" JSONB NOT NULL,
    "outputs" JSONB NOT NULL,
    "propertyId" UUID,

    CONSTRAINT "MortgageCalculation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialParameter" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "key" TEXT NOT NULL,
    "effectiveFrom" DATE NOT NULL,
    "data" JSONB NOT NULL,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending Verification',
    "notes" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "FinancialParameter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceRequirement" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "requirement" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "referenceUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Action Required',
    "evidence" TEXT NOT NULL DEFAULT '',
    "pending" TEXT NOT NULL DEFAULT '',
    "approval" TEXT NOT NULL DEFAULT '',
    "reviewer" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ComplianceRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceReview" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requirementId" UUID NOT NULL,
    "status" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "reviewer" TEXT NOT NULL,
    "reviewerId" UUID,

    CONSTRAINT "ComplianceReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingConsent" (
    "id" UUID NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "propertyId" UUID,
    "kind" TEXT NOT NULL,
    "grantedBy" TEXT NOT NULL,
    "documentRef" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "withdrawnAt" TIMESTAMP(3),
    "notes" TEXT NOT NULL DEFAULT '',
    "recordedBy" TEXT,

    CONSTRAINT "MarketingConsent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PropertyDataSource_site_key_key" ON "PropertyDataSource"("site", "key");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyFeed_sourceId_name_key" ON "PropertyFeed"("sourceId", "name");

-- CreateIndex
CREATE INDEX "PropertySyncLog_site_created_idx" ON "PropertySyncLog"("site", "created");

-- CreateIndex
CREATE INDEX "PropertySyncLog_sourceId_created_idx" ON "PropertySyncLog"("sourceId", "created");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyLocation_propertyId_key" ON "PropertyLocation"("propertyId");

-- CreateIndex
CREATE INDEX "PropertyLocation_site_municipality_idx" ON "PropertyLocation"("site", "municipality");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyCoordinates_propertyId_key" ON "PropertyCoordinates"("propertyId");

-- CreateIndex
CREATE INDEX "PropertyCoordinates_site_lat_lng_idx" ON "PropertyCoordinates"("site", "lat", "lng");

-- CreateIndex
CREATE INDEX "PropertyMedia_site_propertyId_kind_idx" ON "PropertyMedia"("site", "propertyId", "kind");

-- CreateIndex
CREATE INDEX "PropertyVirtualTour_site_propertyId_published_idx" ON "PropertyVirtualTour"("site", "propertyId", "published");

-- CreateIndex
CREATE INDEX "VirtualTourRoom_tourId_order_idx" ON "VirtualTourRoom"("tourId", "order");

-- CreateIndex
CREATE INDEX "PanoramaImage_tourId_order_idx" ON "PanoramaImage"("tourId", "order");

-- CreateIndex
CREATE INDEX "FloorPlan_tourId_order_idx" ON "FloorPlan"("tourId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Brochure_site_slug_key" ON "Brochure"("site", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "BrochureVersion_brochureId_version_key" ON "BrochureVersion"("brochureId", "version");

-- CreateIndex
CREATE INDEX "BrochureDownload_brochureId_created_idx" ON "BrochureDownload"("brochureId", "created");

-- CreateIndex
CREATE UNIQUE INDEX "MortgageRate_seriesId_key" ON "MortgageRate"("seriesId");

-- CreateIndex
CREATE UNIQUE INDEX "MortgageRate_key_key" ON "MortgageRate"("key");

-- CreateIndex
CREATE UNIQUE INDEX "MortgageRateHistory_seriesId_observedOn_key" ON "MortgageRateHistory"("seriesId", "observedOn");

-- CreateIndex
CREATE INDEX "MortgageCalculation_site_created_idx" ON "MortgageCalculation"("site", "created");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialParameter_key_effectiveFrom_key" ON "FinancialParameter"("key", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "ComplianceRequirement_site_code_key" ON "ComplianceRequirement"("site", "code");

-- CreateIndex
CREATE INDEX "ComplianceReview_requirementId_created_idx" ON "ComplianceReview"("requirementId", "created");

-- CreateIndex
CREATE INDEX "MarketingConsent_site_propertyId_kind_idx" ON "MarketingConsent"("site", "propertyId", "kind");

-- CreateIndex
CREATE INDEX "Property_site_lat_lng_idx" ON "Property"("site", "lat", "lng");

-- CreateIndex
CREATE INDEX "Property_sourceKey_sourceListingKey_idx" ON "Property"("sourceKey", "sourceListingKey");

-- AddForeignKey
ALTER TABLE "PropertyFeed" ADD CONSTRAINT "PropertyFeed_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "PropertyDataSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertySyncLog" ADD CONSTRAINT "PropertySyncLog_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "PropertyDataSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertySyncLog" ADD CONSTRAINT "PropertySyncLog_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "PropertyFeed"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VirtualTourRoom" ADD CONSTRAINT "VirtualTourRoom_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "PropertyVirtualTour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PanoramaImage" ADD CONSTRAINT "PanoramaImage_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "PropertyVirtualTour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PanoramaImage" ADD CONSTRAINT "PanoramaImage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "VirtualTourRoom"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FloorPlan" ADD CONSTRAINT "FloorPlan_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "PropertyVirtualTour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrochureVersion" ADD CONSTRAINT "BrochureVersion_brochureId_fkey" FOREIGN KEY ("brochureId") REFERENCES "Brochure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrochureDownload" ADD CONSTRAINT "BrochureDownload_brochureId_fkey" FOREIGN KEY ("brochureId") REFERENCES "Brochure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrochureDownload" ADD CONSTRAINT "BrochureDownload_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "BrochureVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplianceReview" ADD CONSTRAINT "ComplianceReview_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "ComplianceRequirement"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Duplicate listing prevention: one row per provider listing key per office.
CREATE UNIQUE INDEX "Property_site_sourceKey_sourceListingKey_key"
  ON "Property"("site", "sourceKey", "sourceListingKey")
  WHERE "sourceKey" IS NOT NULL AND "sourceListingKey" IS NOT NULL;

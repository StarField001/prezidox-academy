-- CreateTable
CREATE TABLE "FeatureItem" (
    "id" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT,
    "body" TEXT,
    "category" TEXT,
    "coverImage" TEXT,
    "link" TEXT,
    "location" TEXT,
    "price" INTEGER,
    "startsAt" TIMESTAMP(3),
    "deadline" TIMESTAMP(3),
    "data" JSONB,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "views" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FeatureItem_module_slug_key" ON "FeatureItem"("module", "slug");

-- CreateIndex
CREATE INDEX "FeatureItem_module_published_idx" ON "FeatureItem"("module", "published");

-- CreateIndex
CREATE INDEX "FeatureItem_module_category_idx" ON "FeatureItem"("module", "category");

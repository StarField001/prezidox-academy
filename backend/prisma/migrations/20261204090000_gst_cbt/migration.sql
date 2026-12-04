-- Question: publish/review flag + provenance (for AI-drafted GST answers awaiting admin verification)
ALTER TABLE "Question" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Question" ADD COLUMN "source" TEXT;
CREATE INDEX "Question_category_subject_published_idx" ON "Question"("category", "subject", "published");

-- Entitlement: standalone paid add-ons (first product: "gst"), kept separate from Subscription
CREATE TABLE "Entitlement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "paystackRef" TEXT,
    "amountPaid" INTEGER,
    "paidAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Entitlement_userId_product_key" ON "Entitlement"("userId", "product");
CREATE INDEX "Entitlement_userId_idx" ON "Entitlement"("userId");
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Question: publish/review flag + provenance (for AI-drafted GST answers awaiting admin verification)
ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "published" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "source" TEXT;
CREATE INDEX IF NOT EXISTS "Question_category_subject_published_idx" ON "Question"("category", "subject", "published");

-- Entitlement: standalone paid add-ons (first product: "gst"), kept separate from Subscription
CREATE TABLE IF NOT EXISTS "Entitlement" (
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
CREATE UNIQUE INDEX IF NOT EXISTS "Entitlement_userId_product_key" ON "Entitlement"("userId", "product");
CREATE INDEX IF NOT EXISTS "Entitlement_userId_idx" ON "Entitlement"("userId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'Entitlement_userId_fkey' AND table_name = 'Entitlement'
  ) THEN
    ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

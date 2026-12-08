/**
 * Self-healing schema guard — runs idempotent DDL at boot so the app never 500s
 * because a migration didn't apply on the host. Safe to run every start.
 *
 * Fixes the production outage where the GST migration (Entitlement table +
 * Question.published/source) never applied, making requireAuth (which includes
 * entitlements) and the questions API 500 on every authenticated request.
 */
const stmts = [
  // ── Entitlement (standalone paid add-ons, e.g. GST) ──
  `CREATE TABLE IF NOT EXISTS "Entitlement" (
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
     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
     CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Entitlement_userId_product_key" ON "Entitlement"("userId", "product")`,
  `CREATE INDEX IF NOT EXISTS "Entitlement_userId_idx" ON "Entitlement"("userId")`,
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'Entitlement_userId_fkey' AND table_name = 'Entitlement') THEN
       ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_userId_fkey"
         FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
     END IF;
   END $$`,
  // ── Question: publish/review flag + provenance ──
  `ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "published" BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "source" TEXT`,
  `CREATE INDEX IF NOT EXISTS "Question_category_subject_published_idx" ON "Question"("category", "subject", "published")`,
];

async function ensureSchema(prisma) {
  for (const sql of stmts) {
    try { await prisma.$executeRawUnsafe(sql); }
    catch (e) { console.error('[ensureSchema] statement failed (continuing):', e.message); }
  }
  console.log('[ensureSchema] schema guard complete');
}

module.exports = { ensureSchema };

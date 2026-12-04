/**
 * Import UNILAG GST questions.  node scripts/import-gst.js [seed.json] [--publish]
 * Idempotent (skips questions that already exist). --publish marks them live.
 */
const prisma = require('../src/utils/prisma');
const { seedGst } = require('../src/utils/seedGst');

async function main() {
  const args = process.argv.slice(2).filter(a => a !== '--publish');
  const publish = process.argv.includes('--publish') || process.env.GST_PUBLISH === '1';
  const seedPath = args[0] || null;
  const res = await seedGst({ prisma, publish, seedPath });
  console.log('GST import:', JSON.stringify(res), `publish=${publish}`);
}

main()
  .catch(e => { console.error('Import failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());

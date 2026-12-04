/**
 * Import UNILAG GST questions as UNPUBLISHED drafts (needs admin review).
 *
 *   node scripts/import-gst.js [path-to-seed.json]
 *
 * - category = "gst"
 * - published = false  (students never see them until an admin verifies/publishes)
 * - source   = "gst-import:<subject>"  (review aid)
 * - Idempotent: skips a row if a GST question with the same subject + text already exists.
 */
const path = require('path');
const fs = require('fs');
const prisma = require('../src/utils/prisma');

function genId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let r = '';
  for (let i = 0; i < 10; i++) r += chars.charAt(Math.floor(Math.random() * chars.length));
  return 'q_' + r;
}

async function main() {
  const seedPath = process.argv[2] || path.join(__dirname, 'gst-seed.json');
  const rows = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  console.log(`Loaded ${rows.length} GST questions from ${seedPath}`);

  let created = 0, skipped = 0, bad = 0;
  for (const q of rows) {
    const required = ['subject', 'topic', 'question', 'optionA', 'optionB', 'optionC', 'optionD', 'answer', 'explanation'];
    const missing = required.filter(k => !q[k] || String(q[k]).trim() === '');
    if (missing.length || !['A', 'B', 'C', 'D'].includes(q.answer)) {
      console.warn('SKIP (invalid):', missing.join(','), '-', (q.question || '').slice(0, 60));
      bad++;
      continue;
    }

    const exists = await prisma.question.findFirst({
      where: { category: 'gst', subject: q.subject, question: q.question },
      select: { id: true },
    });
    if (exists) { skipped++; continue; }

    await prisma.question.create({
      data: {
        id: genId(),
        category: 'gst',
        subject: q.subject,
        topic: q.topic,
        year: null,
        question: q.question,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        answer: q.answer,
        explanation: q.explanation,
        difficulty: q.difficulty || 'medium',
        isBattleReady: true,
        isSpeedReady: false,
        published: false,
        source: 'gst-import:' + q.subject,
      },
    });
    created++;
  }

  const totals = await prisma.question.groupBy({
    by: ['subject', 'published'],
    where: { category: 'gst' },
    _count: true,
  });
  console.log(`\nDone. created=${created} skipped(existing)=${skipped} invalid=${bad}`);
  console.log('GST questions by subject/published:');
  totals.forEach(t => console.log(`  ${t.published ? 'PUBLISHED' : 'draft    '} | ${t.subject} | ${t._count}`));
}

main()
  .catch(e => { console.error('Import failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());

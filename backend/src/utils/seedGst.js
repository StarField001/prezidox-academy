/**
 * Idempotent GST question seeder — shared by the CLI script and app startup.
 * Inserts curated GST questions (category "gst"); skips any that already exist
 * (matched on category + subject + question text). Never throws to the caller
 * beyond what the caller catches; returns a small summary.
 */
const path = require('path');
const fs = require('fs');

function genId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let r = '';
  for (let i = 0; i < 10; i++) r += chars.charAt(Math.floor(Math.random() * chars.length));
  return 'q_' + r;
}

// prisma: a PrismaClient to use (the shared one in-app). publish: set published flag.
async function seedGst({ prisma, publish = false, seedPath } = {}) {
  if (!prisma) prisma = require('./prisma');
  const file = seedPath || path.join(__dirname, '..', '..', 'scripts', 'gst-seed.json');
  let rows;
  try {
    rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return { created: 0, skipped: 0, invalid: 0, error: 'seed file unreadable: ' + e.message };
  }

  let created = 0, skipped = 0, invalid = 0;
  for (const q of rows) {
    const required = ['subject', 'topic', 'question', 'optionA', 'optionB', 'optionC', 'optionD', 'answer', 'explanation'];
    const missing = required.filter(k => !q[k] || String(q[k]).trim() === '');
    if (missing.length || !['A', 'B', 'C', 'D'].includes(q.answer)) { invalid++; continue; }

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
        optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
        answer: q.answer,
        explanation: q.explanation,
        difficulty: q.difficulty || 'medium',
        isBattleReady: true,
        isSpeedReady: false,
        // Per-question override: an AI-drafted question can carry "published": false
        // so it stays hidden for admin review even when the bank is published in bulk.
        published: (q.published === true || q.published === false) ? q.published : !!publish,
        source: q.source || ('gst-import:' + q.subject),
      },
    });
    created++;
  }
  return { created, skipped, invalid, total: rows.length };
}

module.exports = { seedGst };

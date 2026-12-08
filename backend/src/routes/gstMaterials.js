/**
 * GST study materials — gated in-app PDF delivery.
 * Files live in backend/materials/<course>/ (NOT in public/), and are streamed
 * only to: anyone logged in for the FREE preview sessions (1–3), or GST-entitled
 * users for everything else. This keeps paid PDFs unreachable by direct URL.
 */
const router = require('express').Router();
const path   = require('path');
const fs     = require('fs');
const { requireAuth, hasEntitlement } = require('../middleware/auth');

const MATERIALS_DIR = path.join(__dirname, '..', '..', 'materials');
const FREE_SESSIONS = [1, 2, 3]; // free preview per course

// Real study-session topics (extracted from the PDFs themselves).
const TOPICS = {
  gst102: [
    'Conception, Nature, Scope & Problems of Philosophy',
    'A Survey of the History of Philosophy',
    'Metaphysics as a Branch of Philosophy',
    'Epistemology as a Branch of Philosophy',
    'Ethics and Aesthetics',
    'Logic and Its Importance',
    'Inference and Argument Types in Logic',
    'Laws of Thought, Formal Rules of Reasoning & Fallacies',
    'The Philosophy of Other Disciplines',
    'Socio-Political Philosophy',
    'African Philosophy',
    'The Concept & Nature of Philosophy of Science',
    'The History and Method of Science',
    'Philosophy, Science and Technology',
    'Philosophy and Its Relevance to Society',
  ],
  gst105: [
    'Listening Skills',
    'Speaking Skills I: The Sounds of English',
    'Speaking Skills II: Syllable, Stress & Intonation',
    'Reading Skills I: Strategies for Effective Reading',
    'Reading Skills II: Comprehension & Summary',
    'Reading Skills III: Study Reading',
    'Writing Skills I: The Paragraph',
    'Writing Skills II: Essay Writing',
    'Vocabulary Development',
    'Grammar I: Word Classes & Phrases',
    'Grammar II: Clauses & Sentences',
    'Understanding the Library & Information Resources',
    'Information Retrieval Tools',
    'Search Strategies',
    'Style Manual (In-Text Citation & Referencing)',
  ],
};

const COURSES = {
  gst102: {
    name: 'GST 102 — Philosophy, Logic & Science',
    extras: [
      ['extra-by-academicians.pdf',   'GST 102 by Academicians'],
      ['extra-keypoints-answers.pdf', 'Key Points & Quiz Answers'],
      ['extra-keypoints.pdf',         'GST 102 Key Points'],
      ['extra-philosophy-and-logic.pdf', 'Philosophy and Logic'],
    ],
  },
  gst105: {
    name: 'GST 105/111 — Use of English & Study Skills',
    extras: [
      ['extra-past-questions.pdf',       'Past Questions'],
      ['extra-gst105-notes.pdf',         'GST 105 Notes'],
      ['extra-use-of-library.pdf',       'Use of the Library'],
      ['extra-phonetics-coursebook.pdf', 'Phonetics: A Coursebook'],
    ],
  },
};

// Build the canonical item list for a course (sessions 1–15 + extras).
function itemsFor(course) {
  const items = [];
  for (let n = 1; n <= 15; n++) {
    const topic = (TOPICS[course] || [])[n - 1];
    items.push({
      file: `session-${n}.pdf`,
      title: topic ? `Session ${n}: ${topic}` : `Study Session ${n}`,
      type: 'session',
      num: n,
      free: FREE_SESSIONS.includes(n),
    });
  }
  for (const [file, title] of COURSES[course].extras) {
    items.push({ file, title, type: 'extra', free: false });
  }
  return items;
}

// Whitelist of valid filenames per course (prevents path traversal).
const VALID = {};
for (const c of Object.keys(COURSES)) VALID[c] = new Set(itemsFor(c).map(i => i.file));

// ── GET /api/gst/materials — manifest tailored to the current user ──
router.get('/materials', requireAuth, (req, res) => {
  const gst = hasEntitlement(req.user, 'gst');
  const courses = Object.keys(COURSES).map(c => ({
    id: c,
    name: COURSES[c].name,
    items: itemsFor(c).map(i => ({
      file: i.file, title: i.title, type: i.type, num: i.num || null,
      free: i.free,
      unlocked: i.free || gst,   // may this user open it?
    })),
  }));
  res.json({ gstActive: gst, courses });
});

// ── GET /api/gst/materials/:course/:file — stream one PDF if allowed ──
router.get('/materials/:course/:file', requireAuth, (req, res) => {
  const { course, file } = req.params;
  if (!VALID[course] || !VALID[course].has(file)) {
    return res.status(404).json({ error: 'Material not found.' });
  }
  const isFree = /^session-([123])\.pdf$/.test(file);
  if (!isFree && !hasEntitlement(req.user, 'gst')) {
    return res.status(403).json({ error: 'gst_locked', message: 'Activate GST to read this material.' });
  }
  const abs = path.join(MATERIALS_DIR, course, file);
  if (!fs.existsSync(abs)) return res.status(404).json({ error: 'File missing.' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${file}"`);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  fs.createReadStream(abs).pipe(res);
});

module.exports = router;

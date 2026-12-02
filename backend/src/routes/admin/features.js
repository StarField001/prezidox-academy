/**
 * Admin Feature API — one CRUD surface for every public module.
 *   GET    /api/admin/features/registry          → full registry (for the console)
 *   GET    /api/admin/features/:module           → all items (incl. drafts)
 *   POST   /api/admin/features/:module           → create
 *   PATCH  /api/admin/features/:module/:id        → update
 *   DELETE /api/admin/features/:module/:id        → delete
 */
const router = require('express').Router();
const slugify = require('slugify');
const prisma = require('../../utils/prisma');
const { requireAdmin } = require('../../middleware/adminAuth');
const { MODULES, isModule } = require('../../config/modules');

router.use(requireAdmin);

router.get('/registry', (req, res) => res.json({ modules: MODULES }));

router.get('/:module', async (req, res, next) => {
  try {
    const { module } = req.params;
    if (!isModule(module)) return res.status(404).json({ error: 'Unknown module.' });
    const items = await prisma.featureItem.findMany({
      where: { module },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ items, module: MODULES[module] });
  } catch (err) { next(err); }
});

// Fields a client may set on create/update.
const WRITABLE = ['title', 'summary', 'body', 'category', 'coverImage', 'link',
  'location', 'price', 'startsAt', 'deadline', 'data', 'featured', 'published', 'sortOrder'];

function clean(body) {
  const d = {};
  WRITABLE.forEach(k => { if (body[k] !== undefined) d[k] = body[k]; });
  if (d.price !== undefined && d.price !== null && d.price !== '') d.price = parseInt(d.price) || 0;
  else if (d.price === '' || d.price === null) d.price = null;
  if (d.sortOrder !== undefined) d.sortOrder = parseInt(d.sortOrder) || 0;
  ['startsAt', 'deadline'].forEach(k => {
    if (d[k] === '' || d[k] === null) d[k] = null;
    else if (d[k] !== undefined) d[k] = new Date(d[k]);
  });
  d.featured = !!d.featured;
  return d;
}

router.post('/:module', async (req, res, next) => {
  try {
    const { module } = req.params;
    if (!isModule(module)) return res.status(404).json({ error: 'Unknown module.' });
    const data = clean(req.body);
    if (!data.title) return res.status(400).json({ error: 'Title is required.' });

    const base = slugify(data.title, { lower: true, strict: true }) || 'item';
    let slug = base, n = 1;
    while (await prisma.featureItem.findUnique({ where: { module_slug: { module, slug } } })) slug = `${base}-${n++}`;

    const published = !!req.body.published;
    const item = await prisma.featureItem.create({
      data: { ...data, module, slug, published, publishedAt: published ? new Date() : null },
    });
    res.status(201).json({ item });
  } catch (err) { next(err); }
});

router.patch('/:module/:id', async (req, res, next) => {
  try {
    const { module, id } = req.params;
    if (!isModule(module)) return res.status(404).json({ error: 'Unknown module.' });
    const data = clean(req.body);
    if (req.body.published !== undefined) {
      const prev = await prisma.featureItem.findUnique({ where: { id }, select: { publishedAt: true } });
      data.published = !!req.body.published;
      if (data.published && !(prev && prev.publishedAt)) data.publishedAt = new Date();
    }
    const item = await prisma.featureItem.update({ where: { id }, data });
    res.json({ item });
  } catch (err) { next(err); }
});

router.delete('/:module/:id', async (req, res, next) => {
  try {
    await prisma.featureItem.delete({ where: { id: req.params.id } });
    res.json({ message: 'Deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;

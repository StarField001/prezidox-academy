/**
 * Public Feature API — serves admin-managed module content to everyone.
 *   GET /api/features/registry           → public module registry
 *   GET /api/features/:module            → published items (filter/search/paginate)
 *   GET /api/features/:module/:slug      → single published item (+view count)
 */
const router = require('express').Router();
const prisma = require('../utils/prisma');
const { publicRegistry, isModule } = require('../config/modules');

const CARD_FIELDS = {
  id: true, module: true, title: true, slug: true, summary: true, category: true,
  coverImage: true, link: true, location: true, price: true, startsAt: true,
  deadline: true, data: true, featured: true, publishedAt: true,
};

router.get('/registry', (req, res) => {
  res.json({ modules: publicRegistry() });
});

router.get('/:module', async (req, res, next) => {
  try {
    const { module } = req.params;
    if (!isModule(module)) return res.status(404).json({ error: 'Unknown module.' });

    const { category, search, limit = 50, offset = 0 } = req.query;
    const where = { module, published: true };
    if (category && category !== 'all') where.category = category;
    if (search) {
      where.OR = [
        { title:   { contains: String(search), mode: 'insensitive' } },
        { summary: { contains: String(search), mode: 'insensitive' } },
        { category:{ contains: String(search), mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.featureItem.findMany({
        where,
        orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }],
        take: Math.min(parseInt(limit) || 50, 100),
        skip: parseInt(offset) || 0,
        select: CARD_FIELDS,
      }),
      prisma.featureItem.count({ where }),
    ]);
    res.json({ items, total });
  } catch (err) { next(err); }
});

router.get('/:module/:slug', async (req, res, next) => {
  try {
    const { module, slug } = req.params;
    if (!isModule(module)) return res.status(404).json({ error: 'Unknown module.' });
    const item = await prisma.featureItem.findUnique({ where: { module_slug: { module, slug } } });
    if (!item || !item.published) return res.status(404).json({ error: 'Not found.' });
    prisma.featureItem.update({ where: { id: item.id }, data: { views: { increment: 1 } } }).catch(() => {});
    res.json({ item });
  } catch (err) { next(err); }
});

module.exports = router;

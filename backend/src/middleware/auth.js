const { verifyToken } = require('../utils/jwt');
const prisma = require('../utils/prisma');

// ─── REQUIRE STUDENT AUTH ─────────────────────────────
async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.prezidox_token
      || req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const decoded = verifyToken(token);
    let user;
    try {
      user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: { subscription: true, entitlements: true },
      });
    } catch (e) {
      // Resilience: if the Entitlement relation/table isn't available yet
      // (e.g. a migration hasn't applied), still authenticate without it
      // instead of 500-ing every logged-in request.
      user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: { subscription: true },
      });
      if (user) user.entitlements = [];
    }

    if (!user) {
      return res.status(401).json({ error: 'User not found.' });
    }

    if (user.suspended) {
      return res.status(403).json({ error: 'Your account has been suspended. Contact support.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    next(err);
  }
}

// ─── CHECK TRIAL / SUBSCRIPTION ACCESS ───────────────
// Use after requireAuth to check if user has active access
function requireAccess(req, res, next) {
  const user = req.user;
  const now  = new Date();

  // Check active subscription — null expiresAt means lifetime/manual grant
  const sub = user.subscription;
  if (sub && sub.status === 'active' && (sub.expiresAt === null || sub.expiresAt > now)) {
    return next();
  }

  // Check active trial
  if (user.trialExpiresAt && user.trialExpiresAt > now) {
    return next();
  }

  return res.status(403).json({
    error: 'trial_expired',
    message: 'Your trial has expired. Please subscribe to continue.',
  });
}

// ─── CHECK A STANDALONE ENTITLEMENT (paid add-ons) ───
// hasEntitlement(user, 'gst') — true if active (null expiry = no expiry) or manually granted.
function hasEntitlement(user, product) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const ent = (user.entitlements || []).find(e => e.product === product);
  if (!ent) return false;
  const now = new Date();
  if (ent.status === 'manual') return true;
  return ent.status === 'active' && (ent.expiresAt === null || ent.expiresAt > now);
}

// Gate for UNILAG GST CBT Practice (₦1,000 one-time activation).
function requireGst(req, res, next) {
  if (hasEntitlement(req.user, 'gst')) return next();
  return res.status(403).json({
    error: 'gst_locked',
    message: 'Activate UNILAG GST CBT Practice to continue.',
  });
}

// Picks the right gate by exam category: GST uses its own entitlement,
// everything else uses the Post-UTME trial/subscription access.
function requireExamAccess(req, res, next) {
  const category = (req.query.category || req.body.category || '').toLowerCase();
  if (category === 'gst') return requireGst(req, res, next);
  return requireAccess(req, res, next);
}

module.exports = { requireAuth, requireAccess, requireGst, requireExamAccess, hasEntitlement };

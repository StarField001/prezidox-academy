const router  = require('express').Router();
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');
const prisma  = require('../utils/prisma');
const { requireAuth } = require('../middleware/auth');
const { paymentLimiter } = require('../middleware/rateLimiter');
const { getPlan, initializeTransaction, verifyTransaction, verifyWebhookSignature } = require('../services/paystack');
const emailService = require('../services/email');

// ─── INITIALIZE PAYMENT ───────────────────────────────
router.post('/initialize', requireAuth, paymentLimiter, async (req, res, next) => {
  try {
    const { plan } = req.body;
    const planConfig = getPlan(plan);

    if (!planConfig) {
      return res.status(400).json({ error: 'Invalid plan selected.' });
    }

    // Use the admin-configured price (naira -> kobo) when set; fall back to the
    // hardcoded plan amount. Bounded so a bad setting can't produce a wild charge.
    let amountKobo = planConfig.amount;
    try {
      const { getSettings } = require('./settings');
      const s = await getSettings();
      const naira = Number(s && s.subscriptionPrices && s.subscriptionPrices[plan]);
      if (Number.isInteger(naira) && naira >= 100 && naira <= 500000) {
        amountKobo = naira * 100;
      }
    } catch (e) { /* fall back to planConfig.amount */ }

    // Check if the user already owns what they're trying to buy
    const now = new Date();
    if (planConfig.entitlement) {
      const owned = (req.user.entitlements || []).find(e => e.product === planConfig.product);
      if (owned && (owned.status === 'manual' || (owned.status === 'active' && (owned.expiresAt === null || owned.expiresAt > now)))) {
        return res.status(400).json({ error: 'You have already activated this.' });
      }
    } else {
      const existing = req.user.subscription;
      if (existing && existing.status === 'active' && existing.expiresAt > now) {
        return res.status(400).json({ error: 'You already have an active subscription.' });
      }
    }

    const reference = `pzx_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const callbackUrl = `${process.env.APP_URL}/api/payments/callback?ref=${reference}`;

    const response = await initializeTransaction({
      email:       req.user.email,
      amount:      amountKobo,
      reference,
      callbackUrl,
      metadata: {
        userId:    req.user.id,
        plan,
        planName:  planConfig.name,
      },
    });

    if (!response.status) {
      return res.status(500).json({ error: 'Failed to initialize payment. Please try again.' });
    }

    res.json({
      authorizationUrl: response.data.authorization_url,
      reference:        response.data.reference,
      publicKey:        process.env.PAYSTACK_PUBLIC_KEY,
      email:            req.user.email,
      amount:           amountKobo,
      plan,
      planName:         planConfig.name,
    });
  } catch (err) { next(err); }
});

// ─── PAYMENT CALLBACK (redirect from Paystack) ────────
router.get('/callback', async (req, res, next) => {
  try {
    const { ref } = req.query;
    // This redirect-flow callback is used by GST activation (gst.html). Route
    // failures/success to the right page per plan so GST users aren't bounced to
    // the Post-UTME subscription page.
    if (!ref) return res.redirect('/gst.html?status=failed');

    const response = await verifyTransaction(ref);
    const plan = response && response.data && response.data.metadata && response.data.metadata.plan;
    const isGst = !plan || plan === 'gst'; // default to the GST page (this is the GST flow)
    const failUrl = isGst ? '/gst.html?status=failed' : '/subscription.html?status=failed';
    const okUrl   = isGst ? '/gst-dashboard.html?activated=1' : '/dashboard.html?subscribed=1';

    if (!response.status || response.data.status !== 'success') {
      return res.redirect(failUrl);
    }

    await activateSubscription(response.data);
    res.redirect(okUrl);
  } catch (err) {
    console.error('Payment callback error:', err);
    res.redirect('/gst.html?status=error');
  }
});

// ─── PAYSTACK WEBHOOK ─────────────────────────────────
// Raw body required for signature verification (captured via express.json verify hook)
router.post('/webhook', async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body));
    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ error: 'Invalid signature.' });
    }

    const event = req.body;

    if (event.event === 'charge.success') {
      await activateSubscription(event.data);
    }

    res.status(200).json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(200).json({ received: true }); // always 200 to Paystack
  }
});

// ─── MANUAL VERIFY (fallback) ─────────────────────────
router.get('/verify/:ref', requireAuth, async (req, res, next) => {
  try {
    const response = await verifyTransaction(req.params.ref);
    if (!response.status || response.data.status !== 'success') {
      return res.status(400).json({ error: 'Payment not successful.' });
    }

    await activateSubscription(response.data);
    res.json({ message: 'Payment verified and subscription activated.' });
  } catch (err) { next(err); }
});

// ─── SUBSCRIPTION STATUS ──────────────────────────────
router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const sub  = req.user.subscription;
    const now  = new Date();
    const trialActive = req.user.trialExpiresAt && req.user.trialExpiresAt > now;
    const subActive   = sub && sub.status === 'active' && sub.expiresAt > now;

    const { hasEntitlement } = require('../middleware/auth');
    const gstActive = hasEntitlement(req.user, 'gst');

    res.json({
      hasAccess:   trialActive || subActive,
      trialActive,
      trialExpiresAt: req.user.trialExpiresAt,
      subscription:   sub || null,
      subscriptionActive: subActive,
      entitlements: req.user.entitlements || [],
      gst: { active: gstActive },
    });
  } catch (err) { next(err); }
});

// ─── ACTIVATE SUBSCRIPTION HELPER ────────────────────
async function activateSubscription(paystackData) {
  const { metadata, reference, amount } = paystackData;
  const { userId, plan } = metadata;

  if (!userId || !plan) throw new Error('Missing metadata in Paystack response');

  const planConfig = getPlan(plan);
  if (!planConfig) throw new Error(`Unknown plan: ${plan}`);

  // Defence-in-depth: confirm the amount actually paid meets the plan price.
  // Activation already requires a Paystack-verified 'success' (server-to-server,
  // never trusting the browser) and a signed webhook — this guards the remaining
  // edge: refuse to activate on a short/partial payment. Expected price mirrors
  // the admin-configurable price used at /initialize.
  let expectedKobo = planConfig.amount;
  try {
    const { getSettings } = require('./settings');
    const s = await getSettings();
    const naira = Number(s && s.subscriptionPrices && s.subscriptionPrices[plan]);
    if (Number.isInteger(naira) && naira >= 100 && naira <= 500000) expectedKobo = naira * 100;
  } catch (e) { /* fall back to planConfig.amount */ }
  const paidKobo = Number(amount) || 0;
  if (paidKobo < expectedKobo) {
    console.error(`[PAYMENT] Refusing activation: paid ${paidKobo} < expected ${expectedKobo} for plan ${plan}, ref ${reference}, user ${userId}`);
    throw new Error('Payment amount does not match plan price.');
  }

  // Standalone add-ons (e.g. GST) activate an Entitlement, not a Subscription.
  if (planConfig.entitlement) {
    const data = {
      status:      'active',
      paystackRef: reference,
      amountPaid:  amount,
      paidAt:      new Date(),
      expiresAt:   planConfig.expiresAt ? new Date(planConfig.expiresAt) : null,
    };
    const ent = await prisma.entitlement.upsert({
      where:  { userId_product: { userId, product: planConfig.product } },
      update: data,
      create: { userId, product: planConfig.product, ...data },
      include: { user: true },
    });
    try { emailService.sendSubscriptionConfirmEmail(ent.user, { plan: planConfig.name, expiresAt: ent.expiresAt }); } catch (e) {}
    return ent;
  }

  const sub = await prisma.subscription.upsert({
    where:  { userId },
    update: {
      plan,
      status:     'active',
      paystackRef: reference,
      amountPaid: amount,
      paidAt:     new Date(),
      // No expiry: lifetime access (sentinel far-future date keeps `expiresAt > now` checks true).
      expiresAt:  planConfig.expiresAt ? new Date(planConfig.expiresAt) : new Date('2999-12-31T23:59:59Z'),
    },
    create: {
      userId,
      plan,
      status:     'active',
      paystackRef: reference,
      amountPaid: amount,
      paidAt:     new Date(),
      expiresAt:  planConfig.expiresAt ? new Date(planConfig.expiresAt) : new Date('2999-12-31T23:59:59Z'),
    },
    include: { user: true },
  });

  emailService.sendSubscriptionConfirmEmail(sub.user, sub);
  return sub;
}

// Raw body parser for webhook
function express_raw() {
  return require('express').raw({ type: 'application/json' });
}

module.exports = router;

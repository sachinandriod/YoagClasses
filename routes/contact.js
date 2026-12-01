const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { sendQuery } = require('../lib/email');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.get('/', (req, res) => res.render('contact', { title: 'Contact', values: {}, errors: [], sent: false }));

router.post('/', limiter, async (req, res) => {
  const v = {
    name: String(req.body.name || '').trim().slice(0, 100),
    email: String(req.body.email || '').trim().slice(0, 200),
    phone: String(req.body.phone || '').trim().slice(0, 30),
    message: String(req.body.message || '').trim().slice(0, 3000),
  };
  // honeypot: bots fill the hidden "website" field
  if (req.body.website) return res.render('contact', { title: 'Contact', values: {}, errors: [], sent: true });

  const errors = [];
  if (v.name.length < 2) errors.push('Please enter your name.');
  if (!EMAIL_RE.test(v.email)) errors.push('Please enter a valid email address.');
  if (v.message.length < 10) errors.push('Please write a message (at least 10 characters).');
  if (errors.length) return res.status(400).render('contact', { title: 'Contact', values: v, errors, sent: false });

  try {
    await sendQuery(v);
    res.render('contact', { title: 'Contact', values: {}, errors: [], sent: true });
  } catch (e) {
    console.error('[contact] send failed:', e.message);
    res.status(500).render('contact', { title: 'Contact', values: v, errors: ['Sorry, we could not send your message right now. Please try again later.'], sent: false });
  }
});

module.exports = router;

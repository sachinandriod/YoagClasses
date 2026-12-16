const router = require('express').Router();
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const store = require('../lib/store');
const classes = require('../lib/classes');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
const requireAdmin = (req, res, next) => (req.session.admin ? next() : res.redirect('/admin/login'));

router.get('/login', (req, res) => res.render('admin-login', { title: 'Instructor Login', error: null }));
router.post('/login', loginLimiter, (req, res) => {
  const pw = process.env.ADMIN_PASSWORD;
  if (pw && safeEqual(req.body.password || '', pw)) {
    return req.session.regenerate(() => { req.session.admin = true; res.redirect('/admin'); });
  }
  res.status(401).render('admin-login', { title: 'Instructor Login', error: 'Incorrect password.' });
});
router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

router.get('/', requireAdmin, (req, res) => {
  const sessions = store.all().map((s) => ({ ...s, status: store.status(s) }));
  const base = `${req.protocol}://${req.get('host')}`;
  res.render('admin', { title: 'Instructor Dashboard', sessions, base, classes });
});

router.post('/sessions', requireAdmin, (req, res) => {
  // <input type="datetime-local"> has no timezone; the browser script adds startsAtISO
  const startsAt = new Date(req.body.startsAtISO || req.body.startsAt);
  if (isNaN(startsAt)) return res.redirect('/admin');
  store.create({ title: String(req.body.title || '').slice(0, 80), startsAt: startsAt.toISOString(), durationMin: req.body.durationMin });
  res.redirect('/admin');
});
router.post('/sessions/:id/toggle', requireAdmin, (req, res) => {
  const s = store.all().find((x) => x.id === req.params.id);
  if (s) store.setActive(s.id, !s.active);
  res.redirect('/admin');
});
router.post('/sessions/:id/delete', requireAdmin, (req, res) => { store.remove(req.params.id); res.redirect('/admin'); });

// Host enters the same room as moderator
router.get('/host/:id', requireAdmin, (req, res) => {
  const s = store.all().find((x) => x.id === req.params.id);
  if (!s) return res.redirect('/admin');
  const video = require('../lib/video').forRoom({ room: store.roomFor(s.code), name: 'Instructor', isHost: true });
  res.render('room', { title: s.title, session: s, video, displayName: 'Instructor', isHost: true });
});

module.exports = router;

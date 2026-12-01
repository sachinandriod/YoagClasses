const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const store = require('../lib/store');
const video_ = require('../lib/video');

const limiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

router.get('/', (req, res) => res.render('join', { title: 'Join a Class', error: null, values: { code: req.query.code || '' } }));

router.post('/', limiter, (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const name = String(req.body.name || '').trim().slice(0, 60);
  const fail = (error) => res.status(400).render('join', { title: 'Join a Class', error, values: { code, name } });

  if (!name) return fail('Please enter your name.');
  const s = store.findByCode(code);
  if (!s) return fail('That code is not valid. Please check the code you received.');
  const st = store.status(s);
  if (st === 'disabled') return fail('This session has been cancelled.');
  if (st === 'ended') return fail('This session has ended.');
  if (st === 'upcoming') {
    return fail('Too early! The room opens 15 minutes before class. Please come back then.');
  }
  const video = video_.forRoom({ room: store.roomFor(s.code), name, isHost: false });
  res.render('room', { title: s.title, session: s, video, displayName: name, isHost: false });
});

module.exports = router;

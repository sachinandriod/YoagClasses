const router = require('express').Router();

const classes = require('../lib/classes');
const store = require('../lib/store');

router.get('/', (req, res) => res.render('index', { title: 'Online Yoga Classes', classes }));
router.get('/classes', (req, res) => {
  // public list: no session codes exposed
  const upcoming = store.all()
    .filter((s) => ['upcoming', 'open'].includes(store.status(s)))
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))
    .map((s) => ({ title: s.title, startsAt: s.startsAt, durationMin: s.durationMin, live: store.status(s) === 'open' }));
  res.render('classes', { title: 'Classes & Schedule', classes, upcoming });
});

module.exports = router;

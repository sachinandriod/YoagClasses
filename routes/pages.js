const router = require('express').Router();

const classes = [
  { icon: 'bi-sun', name: 'Morning Flow', level: 'All levels', time: 'Mon / Wed / Fri · 6:30 AM', desc: 'Wake up gently with sun salutations, mobility and breathwork.' },
  { icon: 'bi-lightning-charge', name: 'Vinyasa Power', level: 'Intermediate', time: 'Tue / Thu · 6:00 PM', desc: 'Strong, breath-led sequences to build strength and stamina.' },
  { icon: 'bi-flower1', name: 'Beginner Basics', level: 'Beginner', time: 'Sat · 8:00 AM', desc: 'Learn foundations and alignment in a friendly, slow-paced class.' },
  { icon: 'bi-moon-stars', name: 'Evening Restore', level: 'All levels', time: 'Sun · 7:00 PM', desc: 'Restorative poses and guided meditation to unwind the week.' },
];

router.get('/', (req, res) => res.render('index', { title: 'Online Yoga Classes', classes }));
router.get('/classes', (req, res) => res.render('classes', { title: 'Classes & Schedule', classes }));

module.exports = router;

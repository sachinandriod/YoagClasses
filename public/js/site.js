(function () {
  'use strict';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var $all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Navbar shadow on scroll ---------- */
  var nav = document.querySelector('.site-nav');
  var toTop;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('scrolled', y > 8);
    if (toTop) toTop.classList.toggle('show', y > 600);
  }

  /* ---------- Back to top ---------- */
  if (!document.body.classList.contains('room-body')) {
    toTop = document.createElement('button');
    toTop.type = 'button';
    toTop.className = 'to-top';
    toTop.setAttribute('aria-label', 'Back to top');
    toTop.innerHTML = '<i class="bi bi-arrow-up"></i>';
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
    document.body.appendChild(toTop);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveal ---------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var targets = $all('main .section h2, main .section .eyebrow, main .card-soft, main .trust .item, main .cta, main .hero-panel, main .breath-card');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var t = e.target;
          t.classList.add('in'); io.unobserve(t);
          setTimeout(function () { t.style.transitionDelay = ''; }, 1200);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el) {
      if (el.closest('.modal')) return;
      var siblings = el.parentElement && el.parentElement.parentElement ? $all(':scope > [class*="col"]', el.parentElement.parentElement) : [];
      var idx = siblings.indexOf(el.parentElement);
      el.classList.add('reveal');
      if (idx > 0) el.style.transitionDelay = Math.min(idx, 6) * 70 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- Local time ---------- */
  $all('time.local-time').forEach(function (t) {
    var d = new Date(t.getAttribute('datetime'));
    if (!isNaN(d)) t.textContent = d.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' });
  });

  /* ---------- Weekly schedule helpers ---------- */
  function parseTime(str) {
    var m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(str || '');
    if (!m) return null;
    var h = Number(m[1]) % 12 + (m[3].toUpperCase() === 'PM' ? 12 : 0);
    return { h: h, m: Number(m[2]) };
  }
  var today = DAYS[new Date().getDay()];

  // "Today" tag on cards whose day list includes today
  $all('[data-days]').forEach(function (el) {
    var days = el.getAttribute('data-days').split(',');
    if (days.indexOf(today) === -1) return;
    el.classList.add('is-today');
    var slot = el.querySelector('.today-slot');
    if (slot) slot.innerHTML = '<span class="badge badge-today">Today</span>';
  });

  // "Next up" in hero panel: nearest upcoming weekly class
  var nextEl = document.querySelector('[data-next-class]');
  if (nextEl) {
    var now = new Date();
    var best = null;
    $all('[data-days][data-time]').forEach(function (el) {
      var t = parseTime(el.getAttribute('data-time'));
      if (!t) return;
      el.getAttribute('data-days').split(',').forEach(function (day) {
        var dIdx = DAYS.indexOf(day.trim());
        if (dIdx < 0) return;
        var cand = new Date(now);
        cand.setHours(t.h, t.m, 0, 0);
        var diff = (dIdx - now.getDay() + 7) % 7;
        cand.setDate(cand.getDate() + diff);
        if (cand <= now) cand.setDate(cand.getDate() + 7);
        if (!best || cand < best.at) best = { at: cand, name: el.getAttribute('data-name'), el: el };
      });
    });
    if (best) {
      var dayDiff = Math.round((new Date(best.at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
      var when = dayDiff === 0 ? 'Today' : dayDiff === 1 ? 'Tomorrow' : best.at.toLocaleDateString(undefined, { weekday: 'long' });
      nextEl.innerHTML = '<i class="bi bi-lightning-charge-fill"></i> Next up: <strong>' + best.name.replace(/</g, '&lt;') + '</strong> &middot; ' + when + ', ' +
        best.at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      nextEl.hidden = false;
      best.el.classList.add('is-next');
    }
  }

  /* ---------- Live countdowns for scheduled sessions ---------- */
  var countdowns = $all('[data-countdown]');
  function fmtLeft(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (d > 0) return d + 'd ' + h + 'h ' + m + 'm';
    if (h > 0) return h + 'h ' + m + 'm';
    return m + 'm ' + (sec < 10 ? '0' : '') + sec + 's';
  }
  function tick() {
    var now = Date.now();
    countdowns.forEach(function (el) {
      var start = new Date(el.getAttribute('data-countdown')).getTime();
      var end = start + Number(el.getAttribute('data-duration') || 60) * 60000;
      var card = el.closest('.session-card');
      var state;
      if (now < start - 15 * 60000) { state = 'soon'; el.innerHTML = '<i class="bi bi-hourglass-split"></i> Starts in ' + fmtLeft(start - now); }
      else if (now < start) { state = 'open'; el.innerHTML = '<i class="bi bi-door-open"></i> Doors open &middot; starts in ' + fmtLeft(start - now); }
      else if (now < end) { state = 'live'; el.innerHTML = '<span class="live-dot">Live now</span>'; }
      else { state = 'ended'; el.textContent = 'Ended'; }
      el.setAttribute('data-state', state);
      if (card) card.setAttribute('data-state', state);
    });
  }
  if (countdowns.length) { tick(); setInterval(tick, 1000); }

  /* ---------- Filter chips ---------- */
  $all('[data-filter-group]').forEach(function (group) {
    var target = document.querySelector(group.getAttribute('data-filter-group'));
    if (!target) return;
    var items = $all('[data-level]', target);
    var empty = target.parentElement.querySelector('.filter-empty');
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]');
      if (!btn) return;
      $all('[data-filter]', group).forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
      var f = btn.getAttribute('data-filter');
      var shown = 0;
      items.forEach(function (it) {
        var match = f === 'all' || (f === 'today' ? it.querySelector('.is-today') : it.getAttribute('data-level') === f);
        it.classList.toggle('filtered-out', !match);
        if (match) { shown++; it.classList.remove('pop'); void it.offsetWidth; it.classList.add('pop'); }
      });
      if (empty) empty.hidden = shown > 0;
    });
  });

  /* ---------- Session code formatter ---------- */
  var code = document.querySelector('input.code-input');
  if (code) {
    code.addEventListener('input', function () {
      var raw = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (raw.indexOf('YOGA') === 0) raw = raw.slice(4);
      raw = raw.slice(0, 6);
      code.value = raw ? 'YOGA-' + raw : '';
      code.classList.toggle('is-valid', raw.length === 6);
    });
  }

  /* ---------- Character counters ---------- */
  $all('textarea[maxlength]').forEach(function (ta) {
    var max = Number(ta.getAttribute('maxlength'));
    var c = document.createElement('div');
    c.className = 'char-count';
    ta.insertAdjacentElement('afterend', c);
    var upd = function () { c.textContent = ta.value.length + ' / ' + max; c.classList.toggle('near', ta.value.length > max * 0.9); };
    ta.addEventListener('input', upd); upd();
  });

  /* ---------- Submit loading state ---------- */
  $all('form[data-loading]').forEach(function (f) {
    f.addEventListener('submit', function () {
      var b = f.querySelector('[type=submit]');
      if (!b || !f.checkValidity()) return;
      b.disabled = true;
      b.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>' + (f.getAttribute('data-loading') || 'Please wait…');
    });
  });

  /* ---------- Breathing exercise ---------- */
  var breath = document.querySelector('[data-breath]');
  if (breath) {
    var circle = breath.querySelector('.breath-circle');
    var label = breath.querySelector('.breath-label');
    var btn = breath.querySelector('.breath-toggle');
    var rounds = breath.querySelector('.breath-rounds');
    var phases = [{ t: 'Breathe in', s: 4000, c: 'inhale' }, { t: 'Hold', s: 4000, c: 'hold' }, { t: 'Breathe out', s: 6000, c: 'exhale' }];
    var timer = null, i = 0, n = 0;
    function step() {
      var p = phases[i];
      circle.className = 'breath-circle ' + p.c;
      circle.style.transitionDuration = p.s + 'ms';
      label.textContent = p.t;
      timer = setTimeout(function () {
        i = (i + 1) % phases.length;
        if (i === 0) { n++; rounds.textContent = n + (n === 1 ? ' round' : ' rounds') + ' complete'; }
        step();
      }, p.s);
    }
    btn.addEventListener('click', function () {
      if (timer) {
        clearTimeout(timer); timer = null; i = 0;
        circle.className = 'breath-circle'; label.textContent = 'Paused';
        btn.innerHTML = '<i class="bi bi-play-fill"></i> Resume';
      } else {
        btn.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';
        step();
      }
    });
  }
})();

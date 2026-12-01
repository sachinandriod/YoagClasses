const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, '..', 'data', 'sessions.json');

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; }
}
function save(list) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(list, null, 2)); }

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alike chars
function newCode() {
  let s = '';
  const bytes = crypto.randomBytes(6);
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return 'YOGA-' + s;
}

function roomFor(code) {
  const secret = process.env.SESSION_SECRET || 'dev-secret';
  return 'yoga-' + crypto.createHmac('sha256', secret).update(code).digest('hex').slice(0, 20);
}

function create({ title, startsAt, durationMin }) {
  const list = load();
  const s = {
    id: crypto.randomUUID(),
    title: title || 'Yoga Class',
    code: newCode(),
    startsAt, // ISO string
    durationMin: Number(durationMin) || 60,
    active: true,
    createdAt: new Date().toISOString(),
  };
  list.push(s);
  save(list);
  return s;
}

function all() { return load().sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt)); }

function findByCode(code) {
  const c = String(code || '').trim().toUpperCase();
  return load().find((s) => s.code === c);
}

function setActive(id, active) {
  const list = load();
  const s = list.find((x) => x.id === id);
  if (s) { s.active = active; save(list); }
}
function remove(id) { save(load().filter((x) => x.id !== id)); }

// Joinable from 15 min before start until 30 min after the scheduled end.
function status(s, now = Date.now()) {
  if (!s.active) return 'disabled';
  const start = new Date(s.startsAt).getTime();
  const end = start + s.durationMin * 60000;
  if (now < start - 15 * 60000) return 'upcoming';
  if (now > end + 30 * 60000) return 'ended';
  return 'open';
}

module.exports = { create, all, findByCode, setActive, remove, roomFor, status };

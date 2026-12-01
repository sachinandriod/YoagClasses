// Builds the video-room config. Uses 8x8 JaaS (signed JWT) when configured,
// otherwise falls back to the public Jitsi server (JITSI_DOMAIN).
const crypto = require('crypto');
const fs = require('fs');

const b64url = (b) => Buffer.from(b).toString('base64url');

// Accepts the key however it was pasted (real newlines, literal \n, spaces,
// surrounding quotes) and rebuilds a clean PEM.
function normalizePem(raw) {
  let s = String(raw).trim().replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
  const m = s.match(/-----BEGIN ([A-Z ]*PRIVATE KEY)-----([\s\S]*?)-----END \1-----/);
  if (!m) throw new Error('JAAS private key is missing the BEGIN/END PRIVATE KEY lines');
  const body = m[2].replace(/\s+/g, '');
  return `-----BEGIN ${m[1]}-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END ${m[1]}-----\n`;
}

let cachedKey;
function privateKey() {
  if (cachedKey) return cachedKey;
  let raw = null;
  if (process.env.JAAS_PRIVATE_KEY) raw = process.env.JAAS_PRIVATE_KEY;
  else if (process.env.JAAS_PRIVATE_KEY_PATH) raw = fs.readFileSync(process.env.JAAS_PRIVATE_KEY_PATH, 'utf8');
  if (!raw) return null;
  cachedKey = crypto.createPrivateKey(normalizePem(raw));
  return cachedKey;
}

function jaasEnabled() {
  return Boolean(process.env.JAAS_APP_ID && process.env.JAAS_KEY_ID && (process.env.JAAS_PRIVATE_KEY || process.env.JAAS_PRIVATE_KEY_PATH));
}

function signJwt({ room, name, moderator }) {
  const appId = process.env.JAAS_APP_ID;
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT', kid: `${appId}/${process.env.JAAS_KEY_ID}` };
  const payload = {
    aud: 'jitsi',
    iss: 'chat',
    sub: appId,
    room,
    nbf: now - 10,
    exp: now + 4 * 3600,
    context: {
      user: { id: crypto.randomUUID(), name, moderator: moderator ? 'true' : 'false' },
      features: { livestreaming: 'false', recording: 'false', transcription: 'false', 'outbound-call': 'false' },
    },
  };
  const data = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  let sig;
  try {
    sig = crypto.sign('RSA-SHA256', Buffer.from(data), privateKey());
  } catch (e) {
    console.error('[video] Could not sign JaaS token. Check JAAS_PRIVATE_KEY (paste the whole file incl. BEGIN/END lines):', e.message);
    throw e;
  }
  return `${data}.${b64url(sig)}`;
}

function forRoom({ room, name, isHost }) {
  if (jaasEnabled()) {
    const appId = process.env.JAAS_APP_ID;
    return {
      domain: '8x8.vc',
      roomName: `${appId}/${room}`,
      scriptSrc: `https://8x8.vc/${appId}/external_api.js`,
      jwt: signJwt({ room, name, moderator: isHost }),
    };
  }
  const domain = process.env.JITSI_DOMAIN || 'meet.jit.si';
  return { domain, roomName: room, scriptSrc: `https://${domain}/external_api.js`, jwt: '' };
}

// Hosts that the page must be allowed to talk to (for the CSP)
function allowedHost() { return jaasEnabled() ? '8x8.vc' : (process.env.JITSI_DOMAIN || 'meet.jit.si'); }

module.exports = { forRoom, jaasEnabled, allowedHost };

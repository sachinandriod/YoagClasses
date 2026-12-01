// Builds the video-room config. Uses 8x8 JaaS (signed JWT) when configured,
// otherwise falls back to the public Jitsi server (JITSI_DOMAIN).
const crypto = require('crypto');
const fs = require('fs');

const b64url = (b) => Buffer.from(b).toString('base64url');

function privateKey() {
  if (process.env.JAAS_PRIVATE_KEY_PATH) return fs.readFileSync(process.env.JAAS_PRIVATE_KEY_PATH, 'utf8');
  if (process.env.JAAS_PRIVATE_KEY) return process.env.JAAS_PRIVATE_KEY.replace(/\\n/g, '\n');
  return null;
}

function jaasEnabled() {
  return Boolean(process.env.JAAS_APP_ID && process.env.JAAS_KEY_ID && (process.env.JAAS_PRIVATE_KEY_PATH || process.env.JAAS_PRIVATE_KEY));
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
  const sig = crypto.sign('RSA-SHA256', Buffer.from(data), privateKey());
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

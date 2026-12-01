# Serenity Yoga: online yoga classes website

Node.js + Express + EJS + Bootstrap 5. Live classes run in the browser via Jitsi Meet.

## Run it

```powershell
npm install
copy .env.example .env     # then edit .env (see below)
npm start                  # http://localhost:3000
```

## Configure `.env`

| Key | What to put |
|---|---|
| `SITE_NAME` | Your brand name |
| `OWNER_EMAIL` | Where queries are delivered |
| `SMTP_USER` / `SMTP_PASS` | Gmail address + **App Password** (Google Account → Security → 2-Step Verification → App passwords) |
| `ADMIN_PASSWORD` | Your instructor login password. **Change it.** |
| `SESSION_SECRET` | Long random string. **Change it.** It also keys the private room names. |
| `JAAS_APP_ID`, `JAAS_KEY_ID`, `JAAS_PRIVATE_KEY_PATH` | 8x8 JaaS video (see below) |

## How you run a class
1. Go to `/admin` and sign in.
2. Create a session (title, start time, duration). A code like `YOGA-7K3Q9X` is generated.
3. Click **Copy invite** and paste it into WhatsApp or email to your members.
4. At class time click **Start class** to enter as host.
5. Members open `/join`, enter their name and the code, and are in. The room opens 15 minutes before start and closes 30 minutes after the scheduled end. You can disable or delete a session at any time.

## Queries
The contact form emails you (Reply-To is the member, so you can just reply) and sends the member an automatic confirmation. If SMTP isn't configured, queries are only logged to the console.

## Set up 8x8 JaaS (reliable video)
1. Sign up free at https://jaas.8x8.vc and open the **Developer** → **API Keys** page.
2. Click **Add API key** → **Generate API key pair**. Download the private key and save it as `jaas-private.pk` in this folder (it is git-ignored; never share it).
3. Copy your **AppID** (looks like `vpaas-magic-cookie-xxxxxxxx`) and the **Key ID** (the part after the slash in the `kid`) into `.env` as `JAAS_APP_ID` and `JAAS_KEY_ID`.
4. Restart the server. You (host) join as moderator; members join as participants. Without these values the site falls back to the public meet.jit.si, which limits embedded use.

The free tier has a monthly limit on active users; check the JaaS pricing page for the current number.

## Deploying
Set `NODE_ENV=production`, serve over HTTPS (camera and mic require it) behind a reverse proxy or a host like Render, Railway or a VPS. Session data lives in `data/sessions.json`; on hosts with an ephemeral disk, back it up or move to a database.

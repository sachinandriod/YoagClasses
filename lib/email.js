const nodemailer = require('nodemailer');

let transporter;
function getTransport() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function sendQuery({ name, email, phone, message }) {
  const t = getTransport();
  const site = process.env.SITE_NAME || 'Yoga';
  if (!t) {
    console.warn('[email] SMTP not configured. Query logged only:', { name, email, phone, message });
    return { sent: false };
  }
  // 1) to the owner; Reply-To is the member so you can just hit Reply
  await t.sendMail({
    from: `"${site} Website" <${process.env.SMTP_USER}>`,
    to: process.env.OWNER_EMAIL || process.env.SMTP_USER,
    replyTo: `"${name.replace(/["\r\n]/g, '')}" <${email}>`,
    subject: `New yoga query from ${name.replace(/[\r\n]/g, ' ')}`,
    text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || '-'}\n\n${message}`,
    html: `<h2>New query</h2><p><b>Name:</b> ${esc(name)}<br><b>Email:</b> ${esc(email)}<br><b>Phone:</b> ${esc(phone || '-')}</p><p>${esc(message).replace(/\n/g, '<br>')}</p>`,
  });
  // 2) auto-confirmation to the member (failure here must not fail the request)
  t.sendMail({
    from: `"${site}" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `We received your message - ${site}`,
    text: `Hi ${name},\n\nThanks for reaching out! We received your query and will reply soon.\n\nNamaste,\n${site}`,
  }).catch((e) => console.warn('[email] confirmation failed:', e.message));
  return { sent: true };
}

module.exports = { sendQuery };

require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');

const app = express();
const JITSI = require('./lib/video').allowedHost();
const IS_PROD = process.env.NODE_ENV === 'production';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
if (IS_PROD) app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", `https://${JITSI}`],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
      frameSrc: [`https://${JITSI}`],
      connectSrc: ["'self'", `https://${JITSI}`, `wss://${JITSI}`],
      formAction: ["'self'"],
    },
  },
  // the room page embeds the Jitsi iframe, which needs camera/mic delegation
  crossOriginEmbedderPolicy: false,
}));
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', `camera=(self "https://${JITSI}"), microphone=(self "https://${JITSI}"), display-capture=(self "https://${JITSI}")`);
  next();
});

app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(express.json({ limit: '20kb' }));
app.use(session({
  name: 'yoga.sid',
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', secure: IS_PROD, maxAge: 8 * 3600 * 1000 },
}));

app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules/bootstrap/dist')));
app.use('/vendor/icons', express.static(path.join(__dirname, 'node_modules/bootstrap-icons/font')));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.siteName = process.env.SITE_NAME || 'Serenity Yoga';
  res.locals.path = req.path;
  res.locals.jitsi = JITSI;
  next();
});

app.use('/', require('./routes/pages'));
app.use('/contact', require('./routes/contact'));
app.use('/join', require('./routes/join'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).render('404', { title: 'Page not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('404', { title: 'Something went wrong' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Yoga site running at http://localhost:${PORT}`));

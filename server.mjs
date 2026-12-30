import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SpaceTen } from './spaceten-sdk.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, 'data');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));
app.use(session({
  name: 'snail.sid',
  secret: process.env.SESSION_SECRET || 'local-development-secret-change-before-deploying',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 30
  }
}));

const hasSpaceTenConfig = Boolean(
  process.env.SPACETEN_ORIGIN &&
  process.env.SPACETEN_CLIENT_ID &&
  process.env.SPACETEN_CLIENT_SECRET &&
  process.env.SPACETEN_REDIRECT_URI
);

const spaceTen = hasSpaceTenConfig
  ? new SpaceTen({
      origin: process.env.SPACETEN_ORIGIN,
      clientId: process.env.SPACETEN_CLIENT_ID,
      clientSecret: process.env.SPACETEN_CLIENT_SECRET,
      redirectUri: process.env.SPACETEN_REDIRECT_URI
    })
  : null;

await fs.mkdir(DATA_DIR, { recursive: true });
const emptyGame = () => ({ coins: 0, totalClicks: 0, timeSpent: 0, maxTx: 0, history: [] });
const fileFor = (sid) => path.join(DATA_DIR, `${sid.replace(/[^a-zA-Z0-9_-]/g, '')}.json`);

app.get('/api/me', (req, res) => {
  res.json({ authenticated: false, profile: null, mode: 'local' });
});

app.get('/api/load', async (req, res, next) => {
  try {
    const file = fileFor(req.sessionID);
    try {
      const data = JSON.parse(await fs.readFile(file, 'utf8'));
      res.json({ success: true, gameData: data });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      res.json({ success: true, gameData: emptyGame() });
    }
  } catch (error) { next(error); }
});

app.post('/api/save', async (req, res, next) => {
  try {
    const body = req.body || {};
    const data = {
      coins: Math.max(0, Number(body.coins) || 0),
      totalClicks: Math.max(0, Number(body.totalClicks) || 0),
      timeSpent: Math.max(0, Number(body.timeSpent) || 0),
      maxTx: Math.max(0, Number(body.maxTx) || 0),
      history: Array.isArray(body.history) ? body.history.slice(0, 30).map(item => ({
        label: String(item?.label ?? 'Улиточка').slice(0, 80),
        amount: Math.max(0, Number(item?.amount) || 0)
      })) : []
    };
    await fs.writeFile(fileFor(req.sessionID), JSON.stringify(data, null, 2), 'utf8');
    res.json({ success: true, saved: true });
  } catch (error) { next(error); }
});

// SpaceTen OAuth is intentionally not faked. The official SpaceTen SDK/API
// contract and app credentials must be supplied before these routes can be enabled.
app.get('/auth/spaceten/start', (_req, res) => {
  res.status(501).send('SpaceTen OAuth пока не настроен. Нужны официальные SDK-инструкции и OAuth-данные приложения.');
});
app.get('/auth/spaceten/callback', (_req, res) => {
  res.status(501).send('SpaceTen OAuth callback пока не настроен.');
});
app.post('/auth/spaceten/signout', (_req, res) => {
  res.json({ success: true, message: 'Локальный режим активен; аккаунт SpaceTen не подключён.' });
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ success: false, error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => console.log(`Snail Clicker запущен: http://localhost:${PORT}`));

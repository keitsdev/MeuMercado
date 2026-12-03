const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createClient } = require('@supabase/supabase-js');
const config = require('./config');
const db = require('./db');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: config.frontendOrigin === '*' ? '*' : config.frontendOrigin.split(',').map((value) => value.trim()) }));
app.use(express.json({ limit: '128kb' }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function requireText(value, label, maximum = 200) {
  if (typeof value !== 'string' || !value.trim()) {
    throw Object.assign(new Error(`${label} é obrigatório.`), { status: 400 });
  }
  if (value.trim().length > maximum) {
    throw Object.assign(new Error(`${label} excede o limite de ${maximum} caracteres.`), { status: 400 });
  }
  return value.trim();
}

function requireEmail(value) {
  const email = requireText(value, 'O e-mail', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Introduza um endereço de e-mail válido.'), { status: 400 });
  }
  return email;
}

function requirePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw Object.assign(new Error('A palavra-passe deve ter entre 8 e 128 caracteres.'), { status: 400 });
  }
  return value;
}

const authenticate = asyncRoute(async (req, res, next) => {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) throw Object.assign(new Error('Autenticação necessária.'), { status: 401 });
  const context = await db.authenticate(token);
  if (!context) throw Object.assign(new Error('Sessão inválida ou expirada. Entre novamente.'), { status: 401 });
  req.context = context;
  next();
});

app.get('/api/health', asyncRoute(async (_req, res) => {
  let connected = false;

  if (config.hasSupabaseConfig) {
    const supabaseCheck = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const { error } = await supabaseCheck.from('estabelecimentos').select('id').limit(1);
    connected = !error;
  }

  res.json({
    ok: true,
    service: 'meumercado-api',
    database: config.hasSupabaseConfig ? 'supabase' : 'memory',
    connected,
    environment: config.nodeEnv,
  });
}));

app.post('/api/auth/register', authLimiter, asyncRoute(async (req, res) => {
  const input = {
    marketName: requireText(req.body.marketName, 'O nome do estabelecimento'),
    neighborhood: typeof req.body.neighborhood === 'string' ? req.body.neighborhood.trim().slice(0, 120) : '',
    managerName: requireText(req.body.managerName, 'O nome do gerente'),
    email: requireEmail(req.body.email),
    password: requirePassword(req.body.password),
  };
  const identity = await db.register(input);
  const snapshot = await db.bootstrap({ userId: identity.userId, storeId: identity.storeId });
  res.status(201).json({ ...snapshot, session: { ...snapshot.session, accessToken: identity.token } });
}));

app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
  const identity = await db.login({ email: requireEmail(req.body.email), password: requirePassword(req.body.password) });
  const snapshot = await db.bootstrap({ userId: identity.userId, storeId: identity.storeId });
  res.json({ ...snapshot, session: { ...snapshot.session, accessToken: identity.token } });
}));

app.get('/api/bootstrap', authenticate, asyncRoute(async (req, res) => {
  const snapshot = await db.bootstrap(req.context);
  res.json(snapshot);
}));

app.put('/api/profile', authenticate, asyncRoute(async (req, res) => {
  const session = await db.updateProfile(req.context, req.body);
  res.json({ session: { ...session, accessToken: req.get('authorization').slice(7) } });
}));

app.get('/api/products', authenticate, asyncRoute(async (req, res) => {
  res.json((await db.bootstrap(req.context)).products);
}));

app.post('/api/products', authenticate, asyncRoute(async (req, res) => {
  const product = await db.upsertProduct(req.context, req.body);
  res.status(200).json({ product });
}));

app.delete('/api/products/:id', authenticate, asyncRoute(async (req, res) => {
  await db.removeProduct(req.context, req.params.id);
  res.status(204).end();
}));

app.post('/api/products/:id/stock', authenticate, asyncRoute(async (req, res) => {
  const delta = Number(req.body.delta);
  if (!Number.isInteger(delta) || delta === 0) throw Object.assign(new Error('O movimento de stock deve ser um inteiro diferente de zero.'), { status: 400 });
  const product = await db.adjustStock(req.context, req.params.id, delta);
  res.json({ product });
}));

app.get('/api/alerts', authenticate, asyncRoute(async (req, res) => {
  res.json((await db.bootstrap(req.context)).alerts);
}));

app.patch('/api/alerts/:id', authenticate, asyncRoute(async (req, res) => {
  if (req.body.resolved !== true) throw Object.assign(new Error('A operação disponível é marcar o alerta como resolvido.'), { status: 400 });
  await db.resolveAlert(req.context, req.params.id);
  res.status(204).end();
}));

app.post('/api/alerts/resolve-all', authenticate, asyncRoute(async (req, res) => {
  await db.resolveAllAlerts(req.context);
  res.status(204).end();
}));

app.get('/api/announcements', authenticate, asyncRoute(async (req, res) => {
  res.json((await db.bootstrap(req.context)).announcements);
}));

app.post('/api/announcements', authenticate, asyncRoute(async (req, res) => {
  const announcement = await db.createAnnouncement(req.context, req.body);
  res.status(201).json({ announcement });
}));

app.patch('/api/announcements/:id/pin', authenticate, asyncRoute(async (req, res) => {
  if (typeof req.body.pinned !== 'boolean') throw Object.assign(new Error('O campo pinned tem de ser booleano.'), { status: 400 });
  await db.pinAnnouncement(req.context, req.params.id, req.body.pinned);
  res.status(204).end();
}));

app.delete('/api/announcements/:id', authenticate, asyncRoute(async (req, res) => {
  await db.removeAnnouncement(req.context, req.params.id);
  res.status(204).end();
}));

app.get('/api/reports', authenticate, asyncRoute(async (req, res) => {
  res.json(await db.report(req.context));
}));

app.use((_req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
app.use((error, _req, res, _next) => {
  const status = Number(error.status) || 500;
  if (status >= 500) console.error('[API]', error);
  res.status(status).json({ error: status >= 500 ? 'Ocorreu um erro interno. Consulte os registos do backend.' : error.message });
});

module.exports = app;
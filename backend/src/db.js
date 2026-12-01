const crypto = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const config = require('./config');
const memory = require('./memoryStore');

const admin = config.hasSupabaseConfig
  ? createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

const authClient = config.hasSupabaseConfig
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

function failIf(error) {
  if (error) {
    const err = new Error(error.message || 'Erro ao consultar a base de dados.');
    err.status = error.status || (error.code === '22023' ? 400 : error.code === 'P0002' ? 404 : error.code === '23505' ? 409 : 500);
    throw err;
  }
}

function ensure(condition, message, status = 400) {
  if (!condition) {
    const error = new Error(message);
    error.status = status;
    throw error;
  }
}

function dateToIso(value) {
  if (!value) return null;
  const text = String(value).trim();
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = match ? `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}` : text.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(`${iso}T00:00:00Z`))) {
    throw Object.assign(new Error('A validade tem de estar no formato DD/MM/AAAA.'), { status: 400 });
  }
  return iso;
}

function dateToPt(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    weightVolume: row.weight_volume,
    batch: row.batch || '',
    expiry: dateToPt(row.expiry_date),
    stock: row.stock,
    minStock: row.min_stock,
    costPrice: Number(row.cost_price),
    salePrice: Number(row.sale_price),
    status: row.status,
  };
}

function mapAlert(row) {
  return {
    id: row.id,
    type: row.kind,
    title: row.title,
    description: row.description,
    timestamp: new Date(row.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
    resolved: row.resolved,
    ...(row.product_id ? { targetProductId: row.product_id } : {}),
  };
}

function mapAnnouncement(row) {
  return {
    id: row.id,
    type: row.kind,
    title: row.title,
    message: row.message,
    date: dateToPt(row.created_at),
    pinned: row.pinned,
    ...(row.badge_text ? { badgeText: row.badge_text } : {}),
    status: row.status,
  };
}

function mapProfile(profile, store) {
  return {
    marketName: store.name,
    neighborhood: store.neighborhood || 'Matriz',
    managerName: profile.manager_name,
    email: profile.email,
    storeId: store.id,
  };
}

function normalizeEmail(value) {
  return typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : null;
}

async function register(input) {
  if (!config.hasSupabaseConfig) return memory.createAccount(input);
  const normalizedEmail = input.email.trim().toLowerCase();
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email: normalizedEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: { manager_name: input.managerName.trim() },
  });
  if (authError) {
    const status = /already|registered|exists/i.test(authError.message) ? 409 : 400;
    throw Object.assign(new Error(status === 409 ? 'Já existe uma conta com este e-mail. Entre na conta ou use outro e-mail.' : authError.message), { status });
  }

  const userId = authData.user.id;
  const { data: store, error: storeError } = await admin.from('stores').insert({
    name: input.marketName.trim(), neighborhood: input.neighborhood.trim() || 'Matriz', created_by: userId,
  }).select().single();
  if (storeError) {
    await admin.auth.admin.deleteUser(userId);
    failIf(storeError);
  }

  const { data: profile, error: profileError } = await admin.from('profiles').insert({
    id: userId, store_id: store.id, manager_name: input.managerName.trim(), email: normalizedEmail, role: 'manager',
  }).select().single();
  if (profileError) {
    await admin.from('stores').delete().eq('id', store.id);
    await admin.auth.admin.deleteUser(userId);
    failIf(profileError);
  }

  const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({ email: normalizedEmail, password: input.password });
  if (signInError || !signInData.session) {
    await admin.from('profiles').delete().eq('id', userId);
    await admin.from('stores').delete().eq('id', store.id);
    await admin.auth.admin.deleteUser(userId);
    throw Object.assign(new Error(signInError?.message || 'Não foi possível iniciar a sessão.'), { status: 401 });
  }
  return {
    token: signInData.session.access_token,
    userId,
    storeId: store.id,
    profile: mapProfile(profile, store),
  };
}

async function login(input) {
  if (!config.hasSupabaseConfig) return memory.login(input);
  const { data, error } = await authClient.auth.signInWithPassword({
    email: input.email.trim().toLowerCase(), password: input.password,
  });
  if (error || !data.session || !data.user) {
    throw Object.assign(new Error('E-mail ou palavra-passe incorrectos.'), { status: 401 });
  }
  const userId = data.user.id;
  const { data: profile, error: profileError } = await admin.from('profiles').select('*').eq('id', userId).single();
  failIf(profileError);
  const { data: store, error: storeError } = await admin.from('stores').select('*').eq('id', profile.store_id).single();
  failIf(storeError);
  return { token: data.session.access_token, userId, storeId: store.id, profile: mapProfile(profile, store) };
}

async function authenticate(token) {
  if (!config.hasSupabaseConfig) return memory.authenticate(token);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: profile, error: profileError } = await admin.from('profiles').select('id, store_id').eq('id', data.user.id).maybeSingle();
  if (profileError || !profile) return null;
  return { userId: data.user.id, storeId: profile.store_id };
}

async function bootstrap(context) {
  if (!config.hasSupabaseConfig) return memory.bootstrap(context.storeId);
  const [profileResult, storeResult, productsResult, alertsResult, announcementsResult] = await Promise.all([
    admin.from('profiles').select('*').eq('id', context.userId).single(),
    admin.from('stores').select('*').eq('id', context.storeId).single(),
    admin.from('products').select('*').eq('store_id', context.storeId).order('created_at', { ascending: false }),
    admin.from('alerts').select('*').eq('store_id', context.storeId).order('created_at', { ascending: false }),
    admin.from('announcements').select('*').eq('store_id', context.storeId).order('created_at', { ascending: false }),
  ]);
  [profileResult, storeResult, productsResult, alertsResult, announcementsResult].forEach((result) => failIf(result.error));
  return {
    session: mapProfile(profileResult.data, storeResult.data),
    products: productsResult.data.map(mapProduct),
    alerts: alertsResult.data.map(mapAlert),
    announcements: announcementsResult.data.map(mapAnnouncement),
  };
}

async function updateProfile(context, input) {
  ensure(typeof input.marketName === 'string' && input.marketName.trim(), 'O nome do estabelecimento é obrigatório.');
  ensure(typeof input.managerName === 'string' && input.managerName.trim(), 'O nome do gerente é obrigatório.');
  if (!config.hasSupabaseConfig) return memory.updateProfile(context.storeId, input);
  const normalizedEmail = normalizeEmail(input.email);
  if (normalizedEmail) {
    const { error: authError } = await admin.auth.admin.updateUserById(context.userId, {
      email: normalizedEmail,
      email_confirm: true,
    });
    failIf(authError);
  }
  const { data: store, error: storeError } = await admin.from('stores').update({
    name: input.marketName.trim(), neighborhood: input.neighborhood?.trim() || 'Matriz',
  }).eq('id', context.storeId).select().single();
  failIf(storeError);
  const { data: profile, error: profileError } = await admin.from('profiles').update({
    manager_name: input.managerName.trim(), email: normalizedEmail || undefined,
  }).eq('id', context.userId).select().single();
  failIf(profileError);
  return mapProfile(profile, store);
}

function validateProduct(input) {
  ensure(input && typeof input.name === 'string' && input.name.trim(), 'O nome do produto é obrigatório.');
  ensure(Number.isInteger(Number(input.stock)) && Number(input.stock) >= 0, 'O stock tem de ser um número inteiro igual ou superior a zero.');
  ensure(Number.isInteger(Number(input.minStock)) && Number(input.minStock) >= 0, 'O stock mínimo tem de ser um número inteiro igual ou superior a zero.');
  for (const field of ['costPrice', 'salePrice']) ensure(Number.isFinite(Number(input[field])) && Number(input[field]) >= 0, `O campo ${field} tem de ser um valor válido.`);
}

async function upsertProduct(context, input) {
  validateProduct(input);
  if (!config.hasSupabaseConfig) return memory.upsertProduct(context.storeId, input);
  const requestedId = /^[0-9a-f-]{36}$/i.test(input.id || '') ? input.id : null;
  let id = requestedId || crypto.randomUUID();
  if (requestedId) {
    const { data: existing, error: lookupError } = await admin.from('products').select('id, store_id').eq('id', requestedId).maybeSingle();
    failIf(lookupError);
    if (existing && existing.store_id !== context.storeId) ensure(false, 'Não pode editar produtos de outro estabelecimento.', 404);
    if (!existing) id = crypto.randomUUID();
  }
  const record = {
    id, store_id: context.storeId, name: input.name.trim(), brand: input.brand?.trim() || 'Genérico',
    weight_volume: input.weightVolume?.trim() || '1un', batch: input.batch?.trim() || null,
    expiry_date: dateToIso(input.expiry), stock: Number(input.stock), min_stock: Number(input.minStock),
    cost_price: Number(input.costPrice), sale_price: Number(input.salePrice),
  };
  const { data, error } = await admin.from('products').upsert(record).select().single();
  failIf(error);
  return mapProduct(data);
}

async function removeProduct(context, id) {
  if (!config.hasSupabaseConfig) return memory.removeProduct(context.storeId, id);
  const { data, error } = await admin.from('products').delete().eq('store_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Produto não encontrado.', 404);
}

async function adjustStock(context, id, delta) {
  ensure(Number.isInteger(delta) && delta !== 0, 'O ajuste de stock deve ser um número inteiro diferente de zero.');
  if (!config.hasSupabaseConfig) return memory.adjustStock(context.storeId, id, delta, context.userId);
  const { data, error } = await admin.rpc('adjust_product_stock', {
    p_store_id: context.storeId, p_actor_id: context.userId, p_product_id: id,
    p_delta: delta, p_reason: delta > 0 ? 'Entrada manual' : 'Saída / venda',
  });
  failIf(error);
  const row = Array.isArray(data) ? data[0] : data;
  ensure(row, 'Produto não encontrado.', 404);
  return mapProduct(row);
}

async function resolveAlert(context, id) {
  if (!config.hasSupabaseConfig) return memory.resolveAlert(context.storeId, id);
  const { data, error } = await admin.from('alerts').update({ resolved: true, resolved_at: new Date().toISOString(), resolved_by: context.userId })
    .eq('store_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Alerta não encontrado.', 404);
}

async function resolveAllAlerts(context) {
  if (!config.hasSupabaseConfig) return memory.resolveAllAlerts(context.storeId);
  const { error } = await admin.from('alerts').update({ resolved: true, resolved_at: new Date().toISOString(), resolved_by: context.userId })
    .eq('store_id', context.storeId).eq('resolved', false);
  failIf(error);
}

async function createAnnouncement(context, input) {
  ensure(input && ['Promoção', 'Aviso', 'Validade', 'Informativo'].includes(input.type), 'Categoria de comunicado inválida.');
  ensure(typeof input.title === 'string' && input.title.trim(), 'O título do comunicado é obrigatório.');
  ensure(typeof input.message === 'string' && input.message.trim(), 'A mensagem do comunicado é obrigatória.');
  if (!config.hasSupabaseConfig) return memory.createAnnouncement(context.storeId, input);
  if (input.pinned) {
    const { error: unpinError } = await admin.from('announcements').update({ pinned: false }).eq('store_id', context.storeId);
    failIf(unpinError);
  }
  const { data, error } = await admin.from('announcements').insert({
    store_id: context.storeId, author_id: context.userId, kind: input.type,
    title: input.title.trim(), message: input.message.trim(),
    badge_text: input.badgeText?.trim() || null, pinned: Boolean(input.pinned), status: 'Ativo',
  }).select().single();
  failIf(error);
  return mapAnnouncement(data);
}

async function pinAnnouncement(context, id, pinned) {
  if (!config.hasSupabaseConfig) return memory.pinAnnouncement(context.storeId, id, pinned);
  if (pinned) {
    const { error: unpinError } = await admin.from('announcements').update({ pinned: false }).eq('store_id', context.storeId);
    failIf(unpinError);
  }
  const { data, error } = await admin.from('announcements').update({ pinned: Boolean(pinned) })
    .eq('store_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Comunicado não encontrado.', 404);
}

async function removeAnnouncement(context, id) {
  if (!config.hasSupabaseConfig) return memory.removeAnnouncement(context.storeId, id);
  const { data, error } = await admin.from('announcements').delete().eq('store_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Comunicado não encontrado.', 404);
}

async function report(context) {
  if (!config.hasSupabaseConfig) return memory.report(context.storeId);
  const [products, movements, sales] = await Promise.all([
    admin.from('products').select('id, stock, min_stock').eq('store_id', context.storeId),
    admin.from('stock_movements').select('id, product_id, delta, resulting_stock, reason, created_at').eq('store_id', context.storeId).order('created_at', { ascending: false }).limit(100),
    admin.from('sales').select('id, sold_at, customer, payment_method, total').eq('store_id', context.storeId).order('sold_at', { ascending: false }).limit(100),
  ]);
  [products, movements, sales].forEach((result) => failIf(result.error));
  return {
    productCount: products.data.length,
    lowStockCount: products.data.filter((item) => item.stock <= item.min_stock).length,
    stockMovements: movements.data,
    sales: sales.data,
    note: sales.data.length ? null : 'Ainda não existem vendas registadas.',
  };
}

module.exports = {
  register, login, authenticate, bootstrap, updateProfile, upsertProduct, removeProduct,
  adjustStock, resolveAlert, resolveAllAlerts, createAnnouncement, pinAnnouncement,
  removeAnnouncement, report,
};

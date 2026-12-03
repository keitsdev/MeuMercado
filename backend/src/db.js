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
    name: row.nome,
    brand: row.marca,
    weightVolume: row.unidade,
    batch: row.lote || '',
    expiry: dateToPt(row.validade),
    stock: row.stock_atual,
    minStock: row.stock_minimo,
    costPrice: Number(row.preco_custo),
    salePrice: Number(row.preco_venda),
    status: row.estado,
  };
}

function mapAlert(row) {
  return {
    id: row.id,
    type: row.tipo,
    title: row.titulo,
    description: row.descricao,
    timestamp: new Date(row.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
    resolved: row.resolvido,
    ...(row.produto_id ? { targetProductId: row.produto_id } : {}),
  };
}

function mapAnnouncement(row) {
  return {
    id: row.id,
    type: row.tipo,
    title: row.titulo,
    message: row.mensagem,
    date: dateToPt(row.criado_em),
    pinned: row.fixado,
    ...(row.texto_selo ? { badgeText: row.texto_selo } : {}),
    status: row.estado,
  };
}

function mapProfile(profile, store) {
  return {
    marketName: store.nome,
    neighborhood: store.bairro || 'Matriz',
    managerName: profile.nome_gerente,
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
  const { data: store, error: storeError } = await admin.from('estabelecimentos').insert({
    nome: input.marketName.trim(), bairro: input.neighborhood.trim() || 'Matriz', criado_por: userId,
  }).select().single();
  if (storeError) {
    await admin.auth.admin.deleteUser(userId);
    failIf(storeError);
  }

  const { data: profile, error: profileError } = await admin.from('perfis').insert({
    id: userId, estabelecimento_id: store.id, nome_gerente: input.managerName.trim(), email: normalizedEmail, funcao: 'gerente',
  }).select().single();
  if (profileError) {
    await admin.from('estabelecimentos').delete().eq('id', store.id);
    await admin.auth.admin.deleteUser(userId);
    failIf(profileError);
  }

  const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({ email: normalizedEmail, password: input.password });
  if (signInError || !signInData.session) {
    await admin.from('perfis').delete().eq('id', userId);
    await admin.from('estabelecimentos').delete().eq('id', store.id);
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
  const { data: profile, error: profileError } = await admin.from('perfis').select('*').eq('id', userId).single();
  failIf(profileError);
  const { data: store, error: storeError } = await admin.from('estabelecimentos').select('*').eq('id', profile.estabelecimento_id).single();
  failIf(storeError);
  return { token: data.session.access_token, userId, storeId: store.id, profile: mapProfile(profile, store) };
}

async function authenticate(token) {
  if (!config.hasSupabaseConfig) return memory.authenticate(token);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: profile, error: profileError } = await admin.from('perfis').select('id, estabelecimento_id').eq('id', data.user.id).maybeSingle();
  if (profileError || !profile) return null;
  return { userId: data.user.id, storeId: profile.estabelecimento_id };
}

async function bootstrap(context) {
  if (!config.hasSupabaseConfig) return memory.bootstrap(context.storeId);
  const [profileResult, storeResult, productsResult, alertsResult, announcementsResult] = await Promise.all([
    admin.from('perfis').select('*').eq('id', context.userId).single(),
    admin.from('estabelecimentos').select('*').eq('id', context.storeId).single(),
    admin.from('produtos').select('*').eq('estabelecimento_id', context.storeId).order('criado_em', { ascending: false }),
    admin.from('alertas').select('*').eq('estabelecimento_id', context.storeId).order('criado_em', { ascending: false }),
    admin.from('comunicados').select('*').eq('estabelecimento_id', context.storeId).order('criado_em', { ascending: false }),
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
  const { data: store, error: storeError } = await admin.from('estabelecimentos').update({
    nome: input.marketName.trim(), bairro: input.neighborhood?.trim() || 'Matriz',
  }).eq('id', context.storeId).select().single();
  failIf(storeError);
  const { data: profile, error: profileError } = await admin.from('perfis').update({
    nome_gerente: input.managerName.trim(), email: normalizedEmail || undefined,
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
    const { data: existing, error: lookupError } = await admin.from('produtos').select('id, estabelecimento_id').eq('id', requestedId).maybeSingle();
    failIf(lookupError);
    if (existing && existing.estabelecimento_id !== context.storeId) ensure(false, 'Não pode editar produtos de outro estabelecimento.', 404);
    if (!existing) id = crypto.randomUUID();
  }
  const record = {
    id, estabelecimento_id: context.storeId, nome: input.name.trim(), marca: input.brand?.trim() || 'Genérico',
    unidade: input.weightVolume?.trim() || '1un', lote: input.batch?.trim() || null,
    validade: dateToIso(input.expiry), stock_atual: Number(input.stock), stock_minimo: Number(input.minStock),
    preco_custo: Number(input.costPrice), preco_venda: Number(input.salePrice),
  };
  const { data, error } = await admin.from('produtos').upsert(record).select().single();
  failIf(error);
  return mapProduct(data);
}

async function removeProduct(context, id) {
  if (!config.hasSupabaseConfig) return memory.removeProduct(context.storeId, id);
  const { data, error } = await admin.from('produtos').delete().eq('estabelecimento_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Produto não encontrado.', 404);
}

async function adjustStock(context, id, delta) {
  ensure(Number.isInteger(delta) && delta !== 0, 'O ajuste de stock deve ser um número inteiro diferente de zero.');
  if (!config.hasSupabaseConfig) return memory.adjustStock(context.storeId, id, delta, context.userId);
  const { data, error } = await admin.rpc('ajustar_stock', {
    p_estabelecimento_id: context.storeId, p_utilizador_id: context.userId, p_produto_id: id,
    p_variacao: delta, p_motivo: delta > 0 ? 'Entrada manual' : 'Saída / venda',
  });
  failIf(error);
  const row = Array.isArray(data) ? data[0] : data;
  ensure(row, 'Produto não encontrado.', 404);
  return mapProduct(row);
}

async function resolveAlert(context, id) {
  if (!config.hasSupabaseConfig) return memory.resolveAlert(context.storeId, id);
  const { data, error } = await admin.from('alertas').update({ resolvido: true, resolvido_em: new Date().toISOString(), resolvido_por: context.userId })
    .eq('estabelecimento_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Alerta não encontrado.', 404);
}

async function resolveAllAlerts(context) {
  if (!config.hasSupabaseConfig) return memory.resolveAllAlerts(context.storeId);
  const { error } = await admin.from('alertas').update({ resolvido: true, resolvido_em: new Date().toISOString(), resolvido_por: context.userId })
    .eq('estabelecimento_id', context.storeId).eq('resolvido', false);
  failIf(error);
}

async function createAnnouncement(context, input) {
  ensure(input && ['Promoção', 'Aviso', 'Validade', 'Informativo'].includes(input.type), 'Categoria de comunicado inválida.');
  ensure(typeof input.title === 'string' && input.title.trim(), 'O título do comunicado é obrigatório.');
  ensure(typeof input.message === 'string' && input.message.trim(), 'A mensagem do comunicado é obrigatória.');
  if (!config.hasSupabaseConfig) return memory.createAnnouncement(context.storeId, input);
  if (input.pinned) {
    const { error: unpinError } = await admin.from('comunicados').update({ fixado: false }).eq('estabelecimento_id', context.storeId);
    failIf(unpinError);
  }
  const { data, error } = await admin.from('comunicados').insert({
    estabelecimento_id: context.storeId, autor_id: context.userId, tipo: input.type,
    titulo: input.title.trim(), mensagem: input.message.trim(),
    texto_selo: input.badgeText?.trim() || null, fixado: Boolean(input.pinned), estado: 'Ativo',
  }).select().single();
  failIf(error);
  return mapAnnouncement(data);
}

async function pinAnnouncement(context, id, pinned) {
  if (!config.hasSupabaseConfig) return memory.pinAnnouncement(context.storeId, id, pinned);
  if (pinned) {
    const { error: unpinError } = await admin.from('comunicados').update({ fixado: false }).eq('estabelecimento_id', context.storeId);
    failIf(unpinError);
  }
  const { data, error } = await admin.from('comunicados').update({ fixado: Boolean(pinned) })
    .eq('estabelecimento_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Comunicado não encontrado.', 404);
}

async function removeAnnouncement(context, id) {
  if (!config.hasSupabaseConfig) return memory.removeAnnouncement(context.storeId, id);
  const { data, error } = await admin.from('comunicados').delete().eq('estabelecimento_id', context.storeId).eq('id', id).select('id');
  failIf(error);
  ensure(data.length, 'Comunicado não encontrado.', 404);
}

async function report(context) {
  if (!config.hasSupabaseConfig) return memory.report(context.storeId);
  const [products, movements, sales] = await Promise.all([
    admin.from('produtos').select('id, stock_atual, stock_minimo').eq('estabelecimento_id', context.storeId),
    admin.from('movimentos_stock').select('id, produto_id, variacao, stock_resultante, motivo, criado_em').eq('estabelecimento_id', context.storeId).order('criado_em', { ascending: false }).limit(100),
    admin.from('vendas').select('id, data_venda, cliente, metodo_pagamento, total').eq('estabelecimento_id', context.storeId).order('data_venda', { ascending: false }).limit(100),
  ]);
  [products, movements, sales].forEach((result) => failIf(result.error));
  const mappedMovements = movements.data.map((item) => ({
    id: item.id,
    productId: item.produto_id,
    delta: item.variacao,
    resultingStock: item.stock_resultante,
    reason: item.motivo,
    createdAt: item.criado_em,
  }));
  const mappedSales = sales.data.map((item) => ({
    id: item.id,
    soldAt: item.data_venda,
    customer: item.cliente,
    paymentMethod: item.metodo_pagamento,
    total: Number(item.total),
  }));
  return {
    productCount: products.data.length,
    lowStockCount: products.data.filter((item) => item.stock_atual <= item.stock_minimo).length,
    stockMovements: mappedMovements,
    sales: mappedSales,
    note: mappedSales.length ? null : 'Ainda não existem vendas registadas.',
  };
}

module.exports = {
  register, login, authenticate, bootstrap, updateProfile, upsertProduct, removeProduct,
  adjustStock, resolveAlert, resolveAllAlerts, createAnnouncement, pinAnnouncement,
  removeAnnouncement, report,
};

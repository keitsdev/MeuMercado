const crypto = require('node:crypto');

const stores = new Map();
const users = new Map();
const tokens = new Map();

const demoProducts = [
  ['Arroz Tipo 1', 'Camil', '5kg', 'AR-2026-001', '2026-11-15', 45, 15, 21, 28.9],
  ['Feijão Carioca', 'Kicaldo', '1kg', 'FC-2026-014', '2026-08-20', 32, 15, 6.5, 10.5],
  ['Óleo de Soja', 'Soya', '900ml', 'OS-2026-033', '2026-09-10', 14, 15, 6.2, 8.9],
  ['Açúcar Cristal', 'União', '1kg', 'AC-2026-112', '2026-12-30', 3, 10, 3.1, 5.49],
  ['Café Moído', 'Pilão', '500g', 'CM-2026-089', '2026-07-05', 18, 10, 12, 17.8],
  ['Macarrão Espaguete', 'Barilla', '500g', 'ME-2026-055', '2026-04-12', 0, 10, 4.2, 6.5],
  ['Leite Integral', 'Itambé', '1L', 'LI-2026-402', '2026-05-28', 60, 20, 4.1, 6.29],
  ['Detergente Neutro', 'Ypê', '500ml', 'DN-2026-078', '2026-10-19', 5, 12, 1.8, 2.89],
  ['Iogurte Natural', 'Nestlé', '170g', 'IN-2026-310', '2026-12-08', 6, 12, 2.3, 3.79],
].map(([name, brand, weightVolume, batch, expiry, stock, minStock, costPrice, salePrice]) => ({
  id: crypto.randomUUID(), name, brand, weightVolume, batch, expiry, stock, minStock,
  costPrice, salePrice,
  status: stock === 0 ? 'Esgotado' : stock <= minStock ? 'Baixo' : 'Normal',
}));

function formatDatePt(value) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

function formatTimestamp(value) {
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function makeStore(marketName, neighborhood, managerName, email) {
  const id = crypto.randomUUID();
  const productRows = demoProducts.map((product) => ({ ...product, id: crypto.randomUUID() }));
  const productByBatch = Object.fromEntries(productRows.map((product) => [product.batch, product.id]));
  const now = new Date().toISOString();
  const alerts = [
    ['Estoque Baixo', 'Estoque baixo: Açúcar Cristal', 'Apenas 3 unidades restantes no estoque.', 'AC-2026-112'],
    ['Esgotado', 'Produto esgotado', 'Macarrão Espaguete está sem estoque disponível.', 'ME-2026-055'],
    ['Estoque Baixo', 'Estoque baixo: Detergente Neutro', 'Apenas 5 unidades de Detergente Neutro.', 'DN-2026-078'],
    ['Estoque Baixo', 'Estoque baixo: Iogurte Natural', 'Apenas 6 unidades de Iogurte Natural.', 'IN-2026-310'],
    ['Vencimento', 'Validade próxima: Iogurte Natural', 'Produto vence em 3 dias.', 'IN-2026-310'],
  ].map(([type, title, description, batch], index) => ({
    id: crypto.randomUUID(), type, title, description,
    timestamp: new Date(Date.now() - index * 60_000).toISOString(),
    resolved: false, targetProductId: productByBatch[batch],
  }));
  const announcements = [
    { type: 'Promoção', title: 'Promoção de Café', message: 'Café Pilão 500g com 15% de desconto esta semana!', date: '2026-12-01', pinned: true, badgeText: '15% OFF', status: 'Ativo' },
    { type: 'Aviso', title: 'Fechamento Antecipado', message: 'Nesta sexta fecharemos às 19h. Aproveite para fazer suas compras antes!', date: '2026-11-30', pinned: false, status: 'Ativo' },
    { type: 'Validade', title: 'Atenção Validade Próxima', message: 'Iogurtes da gôndola refrigerada vencem em 3 dias. Verifique o estoque.', date: '2026-11-29', pinned: false, status: 'Ativo' },
  ].map((item) => ({ id: crypto.randomUUID(), ...item }));

  return {
    id,
    profile: { storeId: id, marketName, neighborhood: neighborhood || 'Matriz', managerName, email },
    products: productRows,
    alerts,
    announcements,
    movements: [],
    sales: [],
  };
}

function createAccount({ email, password, marketName, neighborhood, managerName }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (users.has(normalizedEmail)) {
    const error = new Error('Já existe uma conta com este e-mail. Entre na conta ou use outro e-mail.');
    error.status = 409;
    throw error;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  const userId = crypto.randomUUID();
  const store = makeStore(marketName.trim(), neighborhood.trim(), managerName.trim(), normalizedEmail);
  const account = { id: userId, email: normalizedEmail, salt, passwordHash, storeId: store.id };
  users.set(normalizedEmail, account);
  stores.set(store.id, store);
  return issueSession(account);
}

function issueSession(account) {
  const token = crypto.randomBytes(32).toString('base64url');
  tokens.set(token, account.id);
  const store = stores.get(account.storeId);
  return { token, userId: account.id, storeId: account.storeId, profile: structuredClone(store.profile) };
}

function login({ email, password }) {
  const account = users.get(email.trim().toLowerCase());
  if (!account) {
    const error = new Error('E-mail ou palavra-passe incorrectos.');
    error.status = 401;
    throw error;
  }
  const candidate = crypto.scryptSync(password, account.salt, 64);
  const actual = Buffer.from(account.passwordHash, 'hex');
  if (candidate.length !== actual.length || !crypto.timingSafeEqual(candidate, actual)) {
    const error = new Error('E-mail ou palavra-passe incorrectos.');
    error.status = 401;
    throw error;
  }
  return issueSession(account);
}

function authenticate(token) {
  const userId = tokens.get(token);
  if (!userId) return null;
  const account = [...users.values()].find((item) => item.id === userId);
  if (!account) return null;
  return { userId, storeId: account.storeId };
}

function getStore(storeId) {
  const store = stores.get(storeId);
  if (!store) {
    const error = new Error('Estabelecimento não encontrado.');
    error.status = 404;
    throw error;
  }
  return store;
}

function bootstrap(storeId) {
  const store = getStore(storeId);
  return {
    session: structuredClone(store.profile),
    products: store.products.map((product) => ({
      ...product,
      expiry: product.expiry?.includes('/') ? product.expiry : formatDatePt(product.expiry),
    })),
    alerts: store.alerts.map((alert) => ({
      ...alert,
      timestamp: formatTimestamp(alert.timestamp),
    })),
    announcements: store.announcements.map((item) => ({ ...item, date: formatDatePt(item.date) })),
  };
}

function updateProfile(storeId, input) {
  const store = getStore(storeId);
  const account = [...users.entries()].find(([, value]) => value.storeId === storeId)?.[1];
  const email = input.email?.trim().toLowerCase() || store.profile.email;
  if (account && email !== account.email && users.has(email)) {
    const error = new Error('Já existe uma conta com este e-mail.');
    error.status = 409;
    throw error;
  }
  if (account && email !== account.email) {
    users.delete(account.email);
    account.email = email;
    users.set(email, account);
  }
  store.profile = {
    ...store.profile,
    marketName: input.marketName.trim(),
    neighborhood: input.neighborhood.trim() || 'Matriz',
    managerName: input.managerName.trim(),
    email,
  };
  return structuredClone(store.profile);
}

function upsertProduct(storeId, input) {
  const store = getStore(storeId);
  const isEdit = store.products.some((product) => product.id === input.id);
  const stock = Number(input.stock);
  const minStock = Number(input.minStock);
  const product = {
    id: isEdit ? input.id : crypto.randomUUID(),
    name: input.name.trim(),
    brand: input.brand.trim() || 'Genérico',
    weightVolume: input.weightVolume.trim() || '1un',
    batch: input.batch.trim() || 'Lote não informado',
    expiry: input.expiry,
    stock,
    minStock,
    costPrice: Number(input.costPrice),
    salePrice: Number(input.salePrice),
    status: stock === 0 ? 'Esgotado' : stock <= minStock ? 'Baixo' : 'Normal',
  };
  if (isEdit) store.products = store.products.map((item) => item.id === product.id ? product : item);
  else store.products.unshift(product);
  syncStockAlert(store, product);
  return structuredClone(product);
}

function syncStockAlert(store, product) {
  const desiredType = product.stock === 0 ? 'Esgotado' : product.stock <= product.minStock ? 'Estoque Baixo' : null;
  for (const alert of store.alerts) {
    if (alert.targetProductId === product.id && ['Esgotado', 'Estoque Baixo'].includes(alert.type) && !alert.resolved) {
      alert.resolved = true;
    }
  }
  if (desiredType) {
    const title = desiredType === 'Esgotado' ? 'Produto esgotado' : `Estoque baixo: ${product.name}`;
    store.alerts.unshift({
      id: crypto.randomUUID(), type: desiredType, title,
      description: desiredType === 'Esgotado'
        ? `${product.name} está sem estoque disponível.`
        : `Restam ${product.stock} unidades de ${product.name}.`,
      timestamp: new Date().toISOString(), resolved: false, targetProductId: product.id,
    });
  }
}

function removeProduct(storeId, productId) {
  const store = getStore(storeId);
  const found = store.products.some((product) => product.id === productId);
  if (!found) {
    const error = new Error('Produto não encontrado.');
    error.status = 404;
    throw error;
  }
  store.products = store.products.filter((product) => product.id !== productId);
  store.alerts = store.alerts.map((alert) => alert.targetProductId === productId ? { ...alert, targetProductId: undefined } : alert);
}

function adjustStock(storeId, productId, delta, userId) {
  const store = getStore(storeId);
  const current = store.products.find((product) => product.id === productId);
  if (!current) {
    const error = new Error('Produto não encontrado.');
    error.status = 404;
    throw error;
  }
  const stock = current.stock + delta;
  if (stock < 0) {
    const error = new Error('A quantidade de saída excede o stock disponível.');
    error.status = 400;
    throw error;
  }
  const updated = { ...current, stock, status: stock === 0 ? 'Esgotado' : stock <= current.minStock ? 'Baixo' : 'Normal' };
  store.products = store.products.map((item) => item.id === productId ? updated : item);
  store.movements.unshift({ id: crypto.randomUUID(), productId, delta, resultingStock: stock, userId, createdAt: new Date().toISOString() });
  if (delta < 0) {
    store.sales.unshift({
      id: crypto.randomUUID(), soldAt: new Date().toISOString(), customer: null,
      paymentMethod: null, total: Number((Math.abs(delta) * current.salePrice).toFixed(2)),
      productName: current.name, quantity: Math.abs(delta), unitPrice: current.salePrice,
    });
  }
  syncStockAlert(store, updated);
  return structuredClone(updated);
}

function resolveAlert(storeId, id) {
  const store = getStore(storeId);
  const alert = store.alerts.find((item) => item.id === id);
  if (!alert) {
    const error = new Error('Alerta não encontrado.');
    error.status = 404;
    throw error;
  }
  alert.resolved = true;
}

function resolveAllAlerts(storeId) {
  const store = getStore(storeId);
  store.alerts.forEach((alert) => { alert.resolved = true; });
}

function createAnnouncement(storeId, input) {
  const store = getStore(storeId);
  if (input.pinned) store.announcements.forEach((item) => { item.pinned = false; });
  const item = {
    id: crypto.randomUUID(), type: input.type, title: input.title.trim(),
    message: input.message.trim(), date: new Date().toISOString().slice(0, 10),
    pinned: Boolean(input.pinned), badgeText: input.badgeText?.trim() || undefined,
    status: 'Ativo',
  };
  store.announcements.unshift(item);
  return { ...item, date: formatDatePt(item.date) };
}

function pinAnnouncement(storeId, id, pinned) {
  const store = getStore(storeId);
  const found = store.announcements.find((item) => item.id === id);
  if (!found) {
    const error = new Error('Comunicado não encontrado.');
    error.status = 404;
    throw error;
  }
  if (pinned) store.announcements.forEach((item) => { item.pinned = false; });
  found.pinned = pinned;
}

function removeAnnouncement(storeId, id) {
  const store = getStore(storeId);
  const before = store.announcements.length;
  store.announcements = store.announcements.filter((item) => item.id !== id);
  if (before === store.announcements.length) {
    const error = new Error('Comunicado não encontrado.');
    error.status = 404;
    throw error;
  }
}

function report(storeId) {
  const store = getStore(storeId);
  return {
    productCount: store.products.length,
    lowStockCount: store.products.filter((product) => product.stock <= product.minStock).length,
    stockMovements: store.movements.map((item) => ({ ...item })),
    sales: store.sales.map((sale) => ({ ...sale })),
    note: store.sales.length ? null : 'Ainda não existem vendas registadas.',
  };
}

module.exports = {
  createAccount, login, authenticate, bootstrap, updateProfile, upsertProduct,
  removeProduct, adjustStock, resolveAlert, resolveAllAlerts, createAnnouncement,
  pinAnnouncement, removeAnnouncement, report,
};

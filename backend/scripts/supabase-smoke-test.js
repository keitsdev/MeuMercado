const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const requiredEnv = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`Falta ${key} em backend/.env; o teste não será executado.`);
    process.exit(1);
  }
}

const apiBase = (process.env.API_BASE_URL || 'http://localhost:4000/api').replace(/\/$/, '');
const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function api(path, { method = 'GET', body, token } = {}) {
  let response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    throw new Error(`Não foi possível contactar ${apiBase}. Inicie o backend antes do teste. ${error.message}`);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`${method} ${path} devolveu HTTP ${response.status}: ${payload?.error || JSON.stringify(payload)}`);
  }
  return payload;
}

function supabaseError(error, operation) {
  if (error) throw new Error(`${operation}: ${error.message}`);
}

async function run() {
  let userId;
  let storeId;
  let accessToken;
  let testFailure;

  try {
    const health = await api('/health');
    assert.equal(health.ok, true, 'O health check não marcou o serviço como OK.');
    assert.equal(health.database, 'supabase', 'O backend está em modo memória, não Supabase.');
    assert.equal(health.connected, true, 'A API responde, mas não conseguiu consultar o Supabase.');
    console.log('OK /api/health: API e consulta Supabase disponíveis.');

    const suffix = randomUUID();
    const registration = await api('/auth/register', {
      method: 'POST',
      body: {
        marketName: `Teste automático ${suffix.slice(0, 8)}`,
        neighborhood: 'Ambiente de teste',
        managerName: 'Teste automatizado',
        email: `meumercado-${suffix}@example.com`,
        password: `T-${randomUUID()}-9a`,
      },
    });
    accessToken = registration.session?.accessToken;
    storeId = registration.session?.storeId;
    assert.ok(accessToken, 'O registo não devolveu accessToken.');
    assert.ok(storeId, 'O registo não devolveu storeId.');

    const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
    supabaseError(authError, 'Não foi possível confirmar o utilizador Supabase criado');
    userId = authData.user?.id;
    assert.ok(userId, 'O token de registo não corresponde a um utilizador Supabase.');

    const productId = randomUUID();
    const salePrice = 12.35;
    const created = await api('/products', {
      method: 'POST',
      token: accessToken,
      body: {
        id: productId,
        name: `Produto teste ${suffix.slice(0, 8)}`,
        brand: 'Teste automático',
        weightVolume: '1 unidade',
        batch: `TEST-${suffix.slice(0, 12)}`,
        expiry: '31/12/2035',
        stock: 10,
        minStock: 2,
        costPrice: 7.25,
        salePrice,
        status: 'Normal',
      },
    });
    assert.equal(created.product?.id, productId, 'O produto criado não corresponde ao UUID de teste.');
    assert.equal(created.product.stock, 10, 'Stock inicial inesperado.');

    const stockIn = await api(`/products/${productId}/stock`, {
      method: 'POST', token: accessToken, body: { delta: 3 },
    });
    assert.equal(stockIn.product.stock, 13, 'A entrada de 3 unidades não actualizou o stock para 13.');

    const stockOut = await api(`/products/${productId}/stock`, {
      method: 'POST', token: accessToken, body: { delta: -2 },
    });
    assert.equal(stockOut.product.stock, 11, 'A saída de 2 unidades não actualizou o stock para 11.');

    const { data: productRow, error: productError } = await admin
      .from('produtos')
      .select('id, estabelecimento_id, stock_atual')
      .eq('id', productId)
      .eq('estabelecimento_id', storeId)
      .single();
    supabaseError(productError, 'Não foi possível ler o produto português no Supabase');
    assert.equal(productRow.stock_atual, 11, 'stock_atual na base não é 11.');

    const { data: movements, error: movementsError } = await admin
      .from('movimentos_stock')
      .select('variacao, stock_resultante')
      .eq('estabelecimento_id', storeId)
      .eq('produto_id', productId);
    supabaseError(movementsError, 'Não foi possível ler movimentos_stock');
    assert.deepEqual(
      movements.map(({ variacao, stock_resultante }) => [variacao, stock_resultante]).sort((a, b) => a[0] - b[0]),
      [[-2, 11], [3, 13]],
      'Os dois movimentos e os saldos resultantes não coincidem com o esperado.',
    );

    const { data: sales, error: salesError } = await admin
      .from('vendas')
      .select('id, total')
      .eq('estabelecimento_id', storeId);
    supabaseError(salesError, 'Não foi possível ler vendas');
    assert.equal(sales.length, 1, 'Esperava exactamente uma venda criada pela saída de stock.');
    assert.equal(Number(sales[0].total), Number((2 * salePrice).toFixed(2)), 'Total da venda inesperado.');

    const { data: saleItems, error: itemsError } = await admin
      .from('itens_venda')
      .select('produto_id, nome_produto, quantidade, preco_unitario, subtotal')
      .eq('venda_id', sales[0].id);
    supabaseError(itemsError, 'Não foi possível ler itens_venda');
    assert.equal(saleItems.length, 1, 'A venda não tem exactamente uma linha de artigo.');
    assert.equal(saleItems[0].produto_id, productId);
    assert.equal(saleItems[0].quantidade, 2);
    assert.equal(Number(saleItems[0].preco_unitario), salePrice);
    assert.equal(Number(saleItems[0].subtotal), Number((2 * salePrice).toFixed(2)));

    const report = await api('/reports', { token: accessToken });
    assert.ok(report.sales.some((sale) => sale.id === sales[0].id), 'O endpoint /api/reports não devolveu a venda criada.');
    assert.ok(report.stockMovements.some((movement) => movement.productId === productId), 'O endpoint /api/reports não devolveu os movimentos.');

    console.log('OK produtos: stock_atual confirmado em 11.');
    console.log('OK movimentos_stock: entrada +3 e saída -2 registadas.');
    console.log('OK vendas/itens_venda: total e artigo confirmados.');
    console.log('OK /api/reports: venda e movimentos devolvidos pela API.');
  } catch (error) {
    testFailure = error;
  } finally {
    // Cada execução cria um estabelecimento isolado; remover a loja antes do utilizador
    // respeita a FK estabelecimentos.criado_por ON DELETE RESTRICT.
    if (!userId && storeId) {
      const { data: profile, error } = await admin
        .from('perfis')
        .select('id')
        .eq('estabelecimento_id', storeId)
        .maybeSingle();
      if (error) {
        console.error(`AVISO: não foi possível localizar o utilizador de teste: ${error.message}`);
        testFailure ||= error;
      } else {
        userId = profile?.id;
      }
    }
    if (storeId) {
      const { error } = await admin.from('estabelecimentos').delete().eq('id', storeId);
      if (error) {
        console.error(`AVISO: não foi possível remover o estabelecimento de teste: ${error.message}`);
        testFailure ||= error;
      }
    }
    if (userId) {
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) {
        console.error(`AVISO: não foi possível remover o utilizador de teste: ${error.message}`);
        testFailure ||= error;
      }
    }
  }

  if (testFailure) throw testFailure;
  console.log('Limpeza concluída; teste Supabase passou.');
}

run().catch((error) => {
  console.error(`TESTE SUPABASE FALHOU: ${error.message}`);
  process.exitCode = 1;
});

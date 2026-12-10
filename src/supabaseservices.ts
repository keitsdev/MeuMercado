import { supabase } from './supabase';
import { Product, AlertItem, Announcement, StoreSession, ThemeMode } from './types';

const toBrDate = (isoDate?: string | null): string => {
  if (!isoDate) return '31/12/2026';
  const clean = isoDate.split('T')[0];
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
};

const toIsoDate = (brDate?: string): string | null => {
  if (!brDate) return null;
  if (brDate.includes('-')) return brDate;
  const [d, m, y] = brDate.split('/');
  if (!d || !m || !y) return null;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
};


export const mapDbProduct = (row: any): Product => ({
  id: row.id,
  name: row.nome,
  brand: row.marca || 'Genérico',
  weightVolume: row.unidade || '1un',
  batch: row.lote || '',
  expiry: toBrDate(row.validade),
  stock: Number(row.stock_atual ?? 0),
  minStock: Number(row.stock_minimo ?? 0),
  costPrice: Number(row.preco_custo ?? 0),
  salePrice: Number(row.preco_venda ?? 0),
  status: row.estado || 'Normal',
});

export const mapDbAlert = (row: any): AlertItem => ({
  id: row.id,
  type: row.tipo,
  title: row.titulo,
  description: row.descricao,
  date: toBrDate(row.criado_em),
  resolved: Boolean(row.resolvido),
});

export const mapDbAnnouncement = (row: any): Announcement => ({
  id: row.id,
  type: row.tipo,
  title: row.titulo,
  message: row.mensagem,
  badgeText: row.texto_selo || undefined,
  pinned: Boolean(row.fixado),
  status: row.estado || 'Ativo',
  date: toBrDate(row.criado_em),
});


export interface ExternalBarcodeResult {
  barcode: string;
  name: string;
  brand: string;
  weightVolume: string;
  category: string;
  imageUrl?: string;
}

export async function fetchExternalBarcodeProduct(
  rawBarcode: string
): Promise<ExternalBarcodeResult | null> {
  const ean = rawBarcode.replace(/\D/g, '');
  if (!ean) return null;

  const sources = [
    {
      url: `https://world.openfoodfacts.org/api/v2/product/${ean}.json`,
      category: 'Alimentos',
    },
    {
      url: `https://world.openbeautyfacts.org/api/v2/product/${ean}.json`,
      category: 'Higiene e Beleza',
    },
    {
      url: `https://world.openproductsfacts.org/api/v2/product/${ean}.json`,
      category: 'Limpeza e Utilidades',
    },
    {
      url: `https://world.openpetfoodfacts.org/api/v2/product/${ean}.json`,
      category: 'Pet Shop',
    },
  ];

  const responses = await Promise.allSettled(
    sources.map(async (src) => {
      const res = await fetch(src.url, {
        headers: { 'User-Agent': 'MeuMercadoApp/1.0' },
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (json.status === 1 && json.product) {
        return { product: json.product, category: src.category };
      }
      return null;
    })
  );

  for (const item of responses) {
    if (item.status === 'fulfilled' && item.value) {
      const { product, category } = item.value;
      const name =
        product.product_name_pt ||
        product.product_name ||
        product.generic_name_pt ||
        '';
      if (!name) continue;

      return {
        barcode: ean,
        name: name.trim(),
        brand: (product.brands || 'Genérico').split(',')[0].trim(),
        weightVolume: (product.quantity || '1un').trim(),
        category,
        imageUrl: product.image_front_small_url || product.image_url || undefined,
      };
    }
  }

  return null;
}


export async function fetchUserSession(userId: string): Promise<StoreSession | null> {
  const { data: perfil, error } = await supabase
    .from('perfis')
    .select('id, estabelecimento_id, nome_gerente, email, estabelecimentos ( nome, bairro )')
    .eq('id', userId)
    .single();

  if (error || !perfil) return null;

  const est: any = Array.isArray(perfil.estabelecimentos)
    ? perfil.estabelecimentos[0]
    : perfil.estabelecimentos;

  return {
    userId: perfil.id,
    estabelecimentoId: perfil.estabelecimento_id,
    marketName: est?.nome || 'Meu Mercado',
    neighborhood: est?.bairro || 'Matriz',
    managerName: perfil.nome_gerente,
    email: perfil.email,
  };
}


export async function loadStoreData(estabelecimentoId: string) {
  const [prodRes, alertRes, comRes, prefRes] = await Promise.all([
    supabase
      .from('produtos')
      .select('*')
      .eq('estabelecimento_id', estabelecimentoId)
      .order('nome', { ascending: true }),
    supabase
      .from('alertas')
      .select('*')
      .eq('estabelecimento_id', estabelecimentoId)
      .order('criado_em', { ascending: false }),
    supabase
      .from('comunicados')
      .select('*')
      .eq('estabelecimento_id', estabelecimentoId)
      .order('criado_em', { ascending: false }),
    supabase
      .from('preferencias_estabelecimento')
      .select('tema')
      .eq('estabelecimento_id', estabelecimentoId)
      .maybeSingle(),
  ]);

  if (prodRes.error) throw prodRes.error;
  if (alertRes.error) throw alertRes.error;
  if (comRes.error) throw comRes.error;

  return {
    products: (prodRes.data || []).map(mapDbProduct),
    alerts: (alertRes.data || []).map(mapDbAlert),
    announcements: (comRes.data || []).map(mapDbAnnouncement),
    themeMode: (prefRes.data?.tema === 'claro' ? 'light' : 'dark') as ThemeMode,
  };
}

export async function saveThemePreferenceDb(estabelecimentoId: string, themeMode: ThemeMode) {
  const temaDb = themeMode === 'light' ? 'claro' : 'escuro';
  const { error } = await supabase
    .from('preferencias_estabelecimento')
    .upsert(
      { estabelecimento_id: estabelecimentoId, tema: temaDb },
      { onConflict: 'estabelecimento_id' }
    );
  if (error) throw error;
}


export async function upsertProductDb(estabelecimentoId: string, product: Product, isNew: boolean) {
  const payload = {
    estabelecimento_id: estabelecimentoId,
    nome: product.name,
    marca: product.brand,
    unidade: product.weightVolume,
    lote: product.batch?.trim() ? product.batch.trim() : null,
    validade: toIsoDate(product.expiry),
    stock_atual: product.stock,
    stock_minimo: product.minStock,
    preco_custo: product.costPrice,
    preco_venda: product.salePrice,
  };

  if (isNew) {
    const { data, error } = await supabase
      .from('produtos')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return mapDbProduct(data);
  } else {
    const { data, error } = await supabase
      .from('produtos')
      .update(payload)
      .eq('id', product.id)
      .eq('estabelecimento_id', estabelecimentoId)
      .select()
      .single();
    if (error) throw error;
    return mapDbProduct(data);
  }
}


export async function deleteProductDb(estabelecimentoId: string, productId: string) {
  const { error } = await supabase
    .from('produtos')
    .delete()
    .eq('id', productId)
    .eq('estabelecimento_id', estabelecimentoId);
  if (error) throw error;
}


export async function adjustStockRpc(
  estabelecimentoId: string,
  userId: string,
  productId: string,
  delta: number
) {
  const motivo = delta > 0 ? 'Entrada via Scanner/Estoque' : 'Saída (Venda)';
  const { data, error } = await supabase.rpc('ajustar_stock', {
    p_estabelecimento_id: estabelecimentoId,
    p_utilizador_id: userId,
    p_produto_id: productId,
    p_variacao: delta,
    p_motivo: motivo,
  });

  if (error) throw error;
  return mapDbProduct(data);
}


export async function resolveAlertDb(estabelecimentoId: string, userId: string, alertId: string) {
  const { error } = await supabase
    .from('alertas')
    .update({
      resolvido: true,
      resolvido_em: new Date().toISOString(),
      resolvido_por: userId,
    })
    .eq('id', alertId)
    .eq('estabelecimento_id', estabelecimentoId);

  if (error) throw error;
}


export async function createAnnouncementDb(
  estabelecimentoId: string,
  userId: string,
  item: Omit<Announcement, 'id'>
) {
  if (item.pinned && item.status === 'Ativo') {
    await supabase
      .from('comunicados')
      .update({ fixado: false })
      .eq('estabelecimento_id', estabelecimentoId)
      .eq('fixado', true);
  }

  const { data, error } = await supabase
    .from('comunicados')
    .insert({
      estabelecimento_id: estabelecimentoId,
      autor_id: userId,
      tipo: item.type,
      titulo: item.title,
      mensagem: item.message,
      texto_selo: item.badgeText || null,
      fixado: item.pinned,
      estado: item.status,
    })
    .select()
    .single();

  if (error) throw error;
  return mapDbAnnouncement(data);
}


export async function togglePinAnnouncementDb(
  estabelecimentoId: string,
  announcementId: string,
  shouldPin: boolean
) {
  if (shouldPin) {
    await supabase
      .from('comunicados')
      .update({ fixado: false })
      .eq('estabelecimento_id', estabelecimentoId)
      .eq('fixado', true);
  }

  const { error } = await supabase
    .from('comunicados')
    .update({ fixado: shouldPin })
    .eq('id', announcementId)
    .eq('estabelecimento_id', estabelecimentoId);

  if (error) throw error;
}

export interface StockMovementItem {
  id: string;
  productId: string;
  productName: string;
  variation: number;
  unitPrice: number;
  totalValue: number;
  reason: string;
  createdAt: string;
}

export async function fetchStockMovements(
  estabelecimentoId: string
): Promise<StockMovementItem[]> {
  const { data, error } = await supabase
    .from('movimentos_stock')
    .select('id, produto_id, variacao, motivo, criado_em, produtos ( nome, preco_venda )')
    .eq('estabelecimento_id', estabelecimentoId)
    .order('criado_em', { ascending: false })
    .limit(200);

  if (error || !data) return [];

  return data.map((row: any) => {
    const prod = Array.isArray(row.produtos) ? row.produtos[0] : row.produtos;
    const variacao = Number(row.variacao ?? 0);
    const unitPrice = Number(prod?.preco_venda ?? 0);
    return {
      id: row.id,
      productId: row.produto_id,
      productName: prod?.nome || 'Produto',
      variation: variacao,
      unitPrice,
      totalValue: Math.abs(variacao) * unitPrice,
      reason: row.motivo || (variacao < 0 ? 'Saída (Venda)' : 'Entrada'),
      createdAt: row.criado_em,
    };
  });
}
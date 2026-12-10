export interface ProdutoExterno {
  codigo_barras: string;
  nome: string;
  marca: string;
  peso_volume: string;
  categoria: string;
  imagem_url: string;
}

export async function buscarProdutoPorCodigoBarras(ean: string): Promise<ProdutoExterno | null> {
  const codigoLimpo = ean.replace(/\D/g, '');
  if (!codigoLimpo) return null;

  // Consulta em paralelo nas 4 bases gratuitas da rede Open Facts
  const endpoints = [
    { url: `https://world.openfoodfacts.org/api/v2/product/${codigoLimpo}.json`, catPadrao: 'Alimentos' },
    { url: `https://world.openbeautyfacts.org/api/v2/product/${codigoLimpo}.json`, catPadrao: 'Higiene e Beleza' },
    { url: `https://world.openproductsfacts.org/api/v2/product/${codigoLimpo}.json`, catPadrao: 'Limpeza e Utilidades' },
    { url: `https://world.openpetfoodfacts.org/api/v2/product/${codigoLimpo}.json`, catPadrao: 'Pet Shop' },
  ];

  const resultados = await Promise.allSettled(
    endpoints.map(async (ep) => {
      const res = await fetch(ep.url, {
        headers: { 'User-Agent': 'MeuMercadoApp/1.0 (contato@meumercado.com.br)' },
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data.status === 1 && data.product) {
        return { product: data.product, catPadrao: ep.catPadrao };
      }
      return null;
    })
  );

  for (const item of resultados) {
    if (item.status === 'fulfilled' && item.value) {
      const { product, catPadrao } = item.value;
      const nome =
        product.product_name_pt ||
        product.product_name ||
        product.generic_name_pt ||
        product.generic_name ||
        'Produto sem nome';

      return {
        codigo_barras: codigoLimpo,
        nome: nome.trim(),
        marca: product.brands ? product.brands.split(',')[0].trim() : 'Genérico',
        peso_volume: product.quantity ? product.quantity.trim() : '1un',
        categoria: catPadrao,
        imagem_url: product.image_front_small_url || product.image_url || '',
      };
    }
  }

  return null;
}
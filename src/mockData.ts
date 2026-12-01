import { Product, AlertItem, Announcement, SaleTransaction } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'Arroz Tipo 1', brand: 'Camil', weightVolume: '5kg', batch: 'AR-2026-001', expiry: '15/11/2026', stock: 45, minStock: 15, costPrice: 21.0, salePrice: 28.9, status: 'Normal' },
  { id: '2', name: 'Feijão Carioca', brand: 'Kicaldo', weightVolume: '1kg', batch: 'FC-2026-014', expiry: '20/08/2026', stock: 32, minStock: 15, costPrice: 6.5, salePrice: 10.5, status: 'Normal' },
  { id: '3', name: 'Óleo de Soja', brand: 'Soya', weightVolume: '900ml', batch: 'OS-2026-033', expiry: '10/09/2026', stock: 14, minStock: 15, costPrice: 6.2, salePrice: 8.9, status: 'Baixo' },
  { id: '4', name: 'Açúcar Cristal', brand: 'União', weightVolume: '1kg', batch: 'AC-2026-112', expiry: '30/12/2026', stock: 3, minStock: 10, costPrice: 3.1, salePrice: 5.49, status: 'Baixo' },
  { id: '5', name: 'Café Moído', brand: 'Pilão', weightVolume: '500g', batch: 'CM-2026-089', expiry: '05/07/2026', stock: 18, minStock: 10, costPrice: 12.0, salePrice: 17.8, status: 'Normal' },
  { id: '6', name: 'Macarrão Espaguete', brand: 'Barilla', weightVolume: '500g', batch: 'ME-2026-055', expiry: '12/04/2026', stock: 0, minStock: 10, costPrice: 4.2, salePrice: 6.5, status: 'Esgotado' },
  { id: '7', name: 'Leite Integral', brand: 'Itambé', weightVolume: '1L', batch: 'LI-2026-402', expiry: '28/05/2026', stock: 60, minStock: 20, costPrice: 4.1, salePrice: 6.29, status: 'Normal' },
  { id: '8', name: 'Detergente Neutro', brand: 'Ypê', weightVolume: '500ml', batch: 'DN-2026-078', expiry: '19/10/2026', stock: 5, minStock: 12, costPrice: 1.8, salePrice: 2.89, status: 'Baixo' },
  { id: '9', name: 'Iogurte Natural', brand: 'Nestlé', weightVolume: '170g', batch: 'IN-2026-310', expiry: '08/12/2026', stock: 6, minStock: 12, costPrice: 2.3, salePrice: 3.79, status: 'Baixo' },
];

export const INITIAL_ALERTS: AlertItem[] = [
  { id: 'a1', type: 'Estoque Baixo', title: 'Estoque baixo: Açúcar Cristal', description: 'Apenas 3 unidades restantes no estoque.', timestamp: '30 de nov. 23:03', resolved: false, targetProductId: '4' },
  { id: 'a2', type: 'Esgotado', title: 'Produto esgotado', description: 'Macarrão Espaguete está sem estoque disponível.', timestamp: '30 de nov. 21:22', resolved: false, targetProductId: '6' },
  { id: 'a3', type: 'Estoque Baixo', title: 'Estoque baixo: Detergente Neutro', description: 'Apenas 5 unidades de Detergente Neutro.', timestamp: '30 de nov. 14:12', resolved: false, targetProductId: '8' },
  { id: 'a4', type: 'Estoque Baixo', title: 'Estoque baixo: Iogurte Natural', description: 'Apenas 6 unidades de Iogurte Natural.', timestamp: '30 de nov. 09:45', resolved: false, targetProductId: '9' },
  { id: 'a5', type: 'Vencimento', title: 'Validade próxima: Iogurte Natural', description: 'Produto vence em 3 dias.', timestamp: '29 de nov. 18:30', resolved: false, targetProductId: '9' },
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  { id: 'c1', type: 'Promoção', title: 'Promoção de Café', message: 'Café Pilão 500g com 15% de desconto esta semana!', date: '01/12/2026', pinned: true, badgeText: '15% OFF', status: 'Ativo' },
  { id: 'c2', type: 'Aviso', title: 'Fechamento Antecipado', message: 'Nesta sexta fecharemos às 19h. Aproveite para fazer suas compras antes!', date: '30/11/2026', status: 'Ativo' },
  { id: 'c3', type: 'Validade', title: 'Atenção Validade Próxima', message: 'Iogurtes da gôndola refrigerada vencem em 3 dias. Verifique o estoque.', date: '29/11/2026', status: 'Ativo' },
];

export const DAILY_SALES_DATA = [
  { day: '1', value: 185.4 }, { day: '2', value: 240.0 }, { day: '3', value: 195.8 },
  { day: '4', value: 310.2 }, { day: '5', value: 275.0 }, { day: '6', value: 420.5 },
  { day: '7', value: 380.1 }, { day: '8', value: 210.0 }, { day: '9', value: 295.4 },
  { day: '10', value: 340.0 }, { day: '11', value: 229.35 }, { day: '12', value: 190.0 },
  { day: '13', value: 314.08 }, { day: '14', value: 265.9 }, { day: '15', value: 410.0 },
  { day: '16', value: 355.2 }, { day: '17', value: 280.4 }, { day: '18', value: 305.0 },
  { day: '19', value: 260.7 }, { day: '20', value: 390.5 }, { day: '21', value: 320.0 },
  { day: '22', value: 386.25 }, { day: '23', value: 298.4 }, { day: '24', value: 342.1 },
  { day: '25', value: 278.9 }, { day: '26', value: 315.6 }, { day: '27', value: 290.0 },
  { day: '28', value: 360.8 }, { day: '29', value: 245.5 }, { day: '30', value: 215.3 },
];

export const RECENT_TRANSACTIONS: SaleTransaction[] = [
  { id: 't1', date: '30/11/2026', customer: 'Maria Silva', items: 'Feijão Carioca, Sabão em Pó...', paymentMethod: 'PIX', total: 64.27 },
  { id: 't2', date: '30/11/2026', customer: 'Carlos Pereira', items: 'Café Moído, Açúcar Cristal', paymentMethod: 'Crédito', total: 23.29 },
  { id: 't3', date: '30/11/2026', customer: 'João Santos', items: 'Pão de Forma, Leite Integral...', paymentMethod: 'Débito', total: 78.40 },
  { id: 't4', date: '29/11/2026', customer: 'Ana Oliveira', items: 'Arroz Tipo 1 (x2), Óleo de Soja', paymentMethod: 'PIX', total: 66.70 },
  { id: 't5', date: '29/11/2026', customer: 'Roberto Lima', items: 'Detergente Neutro, Biscoito...', paymentMethod: 'Dinheiro', total: 42.80 },
];
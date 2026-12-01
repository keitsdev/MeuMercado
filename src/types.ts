export type ScreenName =
  | 'Inicio'
  | 'Estoque'
  | 'Escanear'
  | 'Relatorios'
  | 'Alertas'
  | 'Comunicados'
  | 'Configuracoes';

export type ThemeMode = 'dark' | 'light';

export interface StoreSession {
  marketName: string;
  neighborhood: string;
  managerName: string;
  email: string;
  storeId?: string;
  accessToken?: string;
  isDemo?: boolean;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  weightVolume: string;
  batch: string;
  expiry: string;
  expiryWarning?: string;
  stock: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  status: 'Normal' | 'Baixo' | 'Esgotado';
}

export interface AlertItem {
  id: string;
  type: 'Estoque Baixo' | 'Esgotado' | 'Vencimento';
  title: string;
  description: string;
  timestamp: string;
  resolved: boolean;
  targetProductId?: string;
}

export interface Announcement {
  id: string;
  type: 'Promoção' | 'Aviso' | 'Validade' | 'Informativo';
  title: string;
  message: string;
  date: string;
  pinned?: boolean;
  badgeText?: string;
  status: 'Ativo' | 'Inativo';
}

export interface SaleTransaction {
  id: string;
  date: string;
  customer: string;
  items: string;
  paymentMethod: 'PIX' | 'Crédito' | 'Débito' | 'Dinheiro';
  total: number;
}

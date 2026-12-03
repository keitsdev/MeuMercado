export type ThemeMode = 'dark' | 'light';

export type ScreenName =
  | 'Inicio'
  | 'Estoque'
  | 'Escanear'
  | 'Relatorios'
  | 'Alertas'
  | 'Comunicados'
  | 'Configuracoes';

export interface StoreSession {
  userId?: string;
  estabelecimentoId?: string;
  marketName: string;
  neighborhood: string;
  managerName: string;
  email: string;
}

export type StockStatus = 'Normal' | 'Baixo' | 'Esgotado';

export interface Product {
  id: string;
  name: string;
  brand: string;
  weightVolume: string;
  batch: string;
  expiry: string;
  stock: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  status: StockStatus;
}

export type AlertType = 'Estoque Baixo' | 'Esgotado' | 'Vencimento';

export interface AlertItem {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  date: string;
  resolved: boolean;
}

export type AnnouncementType = 'Promoção' | 'Aviso' | 'Validade' | 'Informativo';

export interface Announcement {
  id: string;
  type: AnnouncementType;
  title: string;
  message: string;
  badgeText?: string;
  pinned: boolean;
  status: 'Ativo' | 'Inativo';
  date: string;
}
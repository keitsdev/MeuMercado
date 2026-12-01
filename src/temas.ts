import { ThemeMode } from './types';

export const temas = {
  dark: {
    background: '#120826',
    sidebar: '#0E061E',
    card: '#1D1038',
    cardElevated: '#261647',
    inputBg: '#160B2E',
    border: '#321E5C',
    primary: '#FFD000',
    primaryText: '#120826',
    text: '#FFFFFF',
    textSecondary: '#A89EC4',
    accentPurple: '#7C3AED',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
  },
  light: {
    background: '#EDE7F6',
    sidebar: '#E1D5F5',
    card: '#F7F4FC',
    cardElevated: '#E5DCFA',
    inputBg: '#FFFFFF',
    border: '#C4B5FD',
    primary: '#6D28D9',
    primaryText: '#FFFFFF',
    text: '#241242',
    textSecondary: '#5E4B82',
    accentPurple: '#7C3AED',
    success: '#059669',
    warning: '#D97706',
    danger: '#DC2626',
    info: '#2563EB',
  },
};

export type AppTheme = typeof temas.dark;
export const getTheme = (mode: ThemeMode): AppTheme => temas[mode];
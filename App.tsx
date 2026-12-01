import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { getTheme } from './src/temas';
import {
  ScreenName,
  ThemeMode,
  StoreSession,
  Product,
  AlertItem,
  Announcement,
} from './src/types';
import {
  INITIAL_PRODUCTS,
  INITIAL_ALERTS,
  INITIAL_ANNOUNCEMENTS,
} from './src/mockData';
import { TelaLogin } from './src/TelaLogin';
import { AppLayout } from './src/AppLayout';
import { TelaInicio } from './src/telaInicio';
import { TelaEstoque } from './src/telaEstoque';
import { TelaEscanear } from './src/telaEscanear';
import { TelaRelatorios } from './src/telaRelatorios';
import { TelaAlertas } from './src/telaAlertas';
import { TelaComunicados } from './src/telaComunicados';
import { TelaConfiguracoes } from './src/telaConfiguracoes';

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [session, setSession] = useState<StoreSession | null>(null);
  const [activeScreen, setActiveScreen] = useState<ScreenName>('Inicio');

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);

  const theme = getTheme(themeMode);

  const handleSaveProduct = (saved: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
  };

  const handleDeleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAdjustStock = (productId: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const newStock = Math.max(0, p.stock + delta);
        const newStatus: Product['status'] =
          newStock === 0 ? 'Esgotado' : newStock <= p.minStock ? 'Baixo' : 'Normal';
        return { ...p, stock: newStock, status: newStatus };
      })
    );
  };


  const handleResolveAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
  };

  const handleResolveAllAlerts = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, resolved: true })));
  };

  const handleAddAnnouncement = (item: Announcement) => {
    setAnnouncements((prev) => {
      const base = item.pinned ? prev.map((a) => ({ ...a, pinned: false })) : prev;
      return [item, ...base];
    });
  };

  const handleTogglePin = (id: string) => {
    setAnnouncements((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, pinned: !a.pinned } : { ...a, pinned: false }
      )
    );
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  if (!session) {
    return (
      <>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <TelaLogin
          theme={theme}
          themeMode={themeMode}
          onToggleTheme={setThemeMode}
          onLogin={(userSession) => {
            setSession(userSession);
            setActiveScreen('Inicio');
          }}
        />
      </>
    );
  }

  const activeAlertsCount = alerts.filter((a) => !a.resolved).length;
  const activeAnnouncementsCount = announcements.filter((a) => a.status === 'Ativo').length;
  const pinnedAnnouncement = announcements.find((a) => a.pinned && a.status === 'Ativo');

  return (
    <>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <AppLayout
        theme={theme}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        session={session}
        alertsCount={activeAlertsCount}
        announcementsCount={activeAnnouncementsCount}
        pinnedAnnouncement={pinnedAnnouncement}
        onLogout={() => setSession(null)}
      >
        {activeScreen === 'Inicio' && (
          <TelaInicio
            theme={theme}
            products={products}
            alerts={alerts}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'Estoque' && (
          <TelaEstoque
            theme={theme}
            products={products}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeScreen === 'Escanear' && (
          <TelaEscanear
            theme={theme}
            products={products}
            onAdjustStock={handleAdjustStock}
            onAddNewProduct={handleSaveProduct}
          />
        )}

        {activeScreen === 'Relatorios' && <TelaRelatorios theme={theme} />}

        {activeScreen === 'Alertas' && (
          <TelaAlertas
            theme={theme}
            alerts={alerts}
            onResolveAlert={handleResolveAlert}
            onResolveAll={handleResolveAllAlerts}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'Comunicados' && (
          <TelaComunicados
            theme={theme}
            announcements={announcements}
            onAddAnnouncement={handleAddAnnouncement}
            onTogglePin={handleTogglePin}
            onDeleteAnnouncement={handleDeleteAnnouncement}
          />
        )}

        {activeScreen === 'Configuracoes' && (
          <TelaConfiguracoes
            theme={theme}
            themeMode={themeMode}
            onChangeTheme={setThemeMode}
            session={session}
            onUpdateSession={setSession}
          />
        )}
      </AppLayout>
    </>
  );
}
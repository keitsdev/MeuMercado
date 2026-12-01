import React, { useState } from 'react';
import { Alert } from 'react-native';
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
import {
  AppSnapshot,
  loadSnapshot,
  saveProduct,
  deleteProduct,
  adjustStock,
  resolveAlert,
  resolveAllAlerts,
  createAnnouncement,
  toggleAnnouncementPin,
  deleteAnnouncement,
  updateStoreProfile,
} from './src/api';
import { TelaLogin } from './src/TelaLogin';
import { AppLayout } from './src/AppLayout';
import { TelaInicio } from './src/telaInicio';
import { TelaEstoque } from './src/telaEstoque';
import { TelaEscanear } from './src/telaEscanear';
import { TelaRelatorios } from './src/telaRelatorios';
import { TelaAlertas } from './src/telaAlertas';
import { TelaComunicados } from './src/telaComunicados';
import { TelaConfiguracoes } from './src/telaConfiguracoes';

function showBackendError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Não foi possível guardar as alterações.';
  Alert.alert('Erro de comunicação', message);
}

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [session, setSession] = useState<StoreSession | null>(null);
  const [activeScreen, setActiveScreen] = useState<ScreenName>('Inicio');

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);

  const theme = getTheme(themeMode);
  const backendToken = session?.accessToken;

  const refreshData = async (token: string) => {
    const snapshot = await loadSnapshot(token);
    setProducts(snapshot.products);
    setAlerts(snapshot.alerts);
    setAnnouncements(snapshot.announcements);
  };

  const handleLogin = (userSession: StoreSession, snapshot?: AppSnapshot) => {
    setSession(userSession);
    if (snapshot) {
      setProducts(snapshot.products);
      setAlerts(snapshot.alerts);
      setAnnouncements(snapshot.announcements);
    } else {
      setProducts(INITIAL_PRODUCTS);
      setAlerts(INITIAL_ALERTS);
      setAnnouncements(INITIAL_ANNOUNCEMENTS);
    }
    setActiveScreen('Inicio');
  };

  const handleLogout = () => {
    setSession(null);
    setProducts(INITIAL_PRODUCTS);
    setAlerts(INITIAL_ALERTS);
    setAnnouncements(INITIAL_ANNOUNCEMENTS);
    setActiveScreen('Inicio');
  };

  const handleSaveProduct = async (saved: Product) => {
    if (!backendToken) {
      setProducts((previous) => {
        const exists = previous.some((product) => product.id === saved.id);
        return exists ? previous.map((product) => product.id === saved.id ? saved : product) : [saved, ...previous];
      });
      return;
    }
    try {
      await saveProduct(backendToken, saved);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!backendToken) {
      setProducts((previous) => previous.filter((product) => product.id !== id));
      return;
    }
    try {
      await deleteProduct(backendToken, id);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleAdjustStock = async (productId: string, delta: number) => {
    if (!backendToken) {
      setProducts((previous) => previous.map((product) => {
        if (product.id !== productId) return product;
        const stock = Math.max(0, product.stock + delta);
        return { ...product, stock, status: stock === 0 ? 'Esgotado' : stock <= product.minStock ? 'Baixo' : 'Normal' };
      }));
      return;
    }
    try {
      await adjustStock(backendToken, productId, delta);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleResolveAlert = async (id: string) => {
    if (!backendToken) {
      setAlerts((previous) => previous.map((alert) => alert.id === id ? { ...alert, resolved: true } : alert));
      return;
    }
    try {
      await resolveAlert(backendToken, id);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleResolveAllAlerts = async () => {
    if (!backendToken) {
      setAlerts((previous) => previous.map((alert) => ({ ...alert, resolved: true })));
      return;
    }
    try {
      await resolveAllAlerts(backendToken);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleAddAnnouncement = async (item: Announcement) => {
    if (!backendToken) {
      setAnnouncements((previous) => {
        const base = item.pinned ? previous.map((announcement) => ({ ...announcement, pinned: false })) : previous;
        return [item, ...base];
      });
      return;
    }
    try {
      await createAnnouncement(backendToken, item);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleTogglePin = async (id: string) => {
    if (!backendToken) {
      setAnnouncements((previous) => previous.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : { ...item, pinned: false },
      ));
      return;
    }
    const current = announcements.find((item) => item.id === id);
    if (!current) return;
    try {
      await toggleAnnouncementPin(backendToken, id, !current.pinned);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!backendToken) {
      setAnnouncements((previous) => previous.filter((item) => item.id !== id));
      return;
    }
    try {
      await deleteAnnouncement(backendToken, id);
      await refreshData(backendToken);
    } catch (error) { showBackendError(error); }
  };

  const handleUpdateSession = async (updated: StoreSession) => {
    if (!backendToken) {
      setSession(updated);
      return;
    }
    const result = await updateStoreProfile(backendToken, updated);
    setSession(result.session);
  };

  if (!session) {
    return (
      <>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <TelaLogin
          theme={theme}
          themeMode={themeMode}
          onToggleTheme={setThemeMode}
          onLogin={handleLogin}
        />
      </>
    );
  }

  const activeAlertsCount = alerts.filter((alert) => !alert.resolved).length;
  const activeAnnouncementsCount = announcements.filter((announcement) => announcement.status === 'Ativo').length;
  const pinnedAnnouncement = announcements.find((announcement) => announcement.pinned && announcement.status === 'Ativo');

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
        onLogout={handleLogout}
      >
        {activeScreen === 'Inicio' && (
          <TelaInicio theme={theme} products={products} alerts={alerts} onNavigate={setActiveScreen} />
        )}

        {activeScreen === 'Estoque' && (
          <TelaEstoque theme={theme} products={products} onSaveProduct={handleSaveProduct} onDeleteProduct={handleDeleteProduct} />
        )}

        {activeScreen === 'Escanear' && (
          <TelaEscanear theme={theme} products={products} onAdjustStock={handleAdjustStock} onAddNewProduct={handleSaveProduct} />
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
            onUpdateSession={handleUpdateSession}
          />
        )}
      </AppLayout>
    </>
  );
}

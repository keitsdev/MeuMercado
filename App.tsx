import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { temas } from './src/temas';
import {
  ThemeMode,
  ScreenName,
  StoreSession,
  Product,
  AlertItem,
  Announcement,
} from './src/types';
import { supabase } from './src/supabase';
import {
  fetchUserSession,
  loadStoreData,
  fetchStockMovements,
  StockMovementItem,
  upsertProductDb,
  deleteProductDb,
  adjustStockRpc,
  resolveAlertDb,
  createAnnouncementDb,
  togglePinAnnouncementDb,
} from './src/supabaseservices';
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
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<ScreenName>('Inicio');

  const [products, setProducts] = useState<Product[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [movements, setMovements] = useState<StockMovementItem[]>([]);

  const theme = temas[themeMode];

  const syncFromSupabase = async (estId: string) => {
    const [store, movs] = await Promise.all([
      loadStoreData(estId),
      fetchStockMovements(estId),
    ]);
    setProducts(store.products);
    setAlerts(store.alerts);
    setAnnouncements(store.announcements);
    setThemeMode(store.themeMode);
    setMovements(movs);
  };

  // Verifica se já existe sessão ativa ao abrir/recarregar
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          const userSession = await fetchUserSession(data.session.user.id);
          if (userSession?.estabelecimentoId) {
            setSession(userSession);
            await syncFromSupabase(userSession.estabelecimentoId);
          }
        }
      } finally {
        setBooting(false);
      }
    };

    checkSession();
  }, []);

  const handleLoginSuccess = async (newSession: StoreSession) => {
    setSession(newSession);
    if (newSession.estabelecimentoId) {
      await syncFromSupabase(newSession.estabelecimentoId);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProducts([]);
    setAlerts([]);
    setAnnouncements([]);
    setMovements([]);
    setActiveScreen('Inicio');
  };

  const handleSaveProduct = async (product: Product) => {
    if (!session?.estabelecimentoId) return;
    const isNew = !products.some((p) => p.id === product.id);
    try {
      await upsertProductDb(session.estabelecimentoId, product, isNew);
      await syncFromSupabase(session.estabelecimentoId);
    } catch (err: any) {
      Alert.alert('Erro ao salvar produto', err?.message || 'Verifique os dados informados.');
    }
  };

  const handleResolveAllAlerts = async () => {
    if (!session?.estabelecimentoId || !session?.userId) return;
    const pendentes = alerts.filter((a) => !a.resolved);
    try {
      await Promise.all(
        pendentes.map((a) =>
          resolveAlertDb(session.estabelecimentoId!, session.userId!, a.id)
        )
      );
      setAlerts((prev) => prev.map((a) => ({ ...a, resolved: true })));
    } catch (err: any) {
      Alert.alert('Erro ao resolver alertas', err?.message);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!session?.estabelecimentoId) return;
    try {
      await supabase
        .from('comunicados')
        .delete()
        .eq('id', id)
        .eq('estabelecimento_id', session.estabelecimentoId);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } catch (err: any) {
      Alert.alert('Erro ao excluir comunicado', err?.message);
    }
  };

  // Excluir produto
  const handleDeleteProduct = async (productId: string) => {
    if (!session?.estabelecimentoId) return;
    try {
      await deleteProductDb(session.estabelecimentoId, productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err: any) {
      Alert.alert('Erro ao excluir', err?.message || 'Não foi possível excluir o produto.');
    }
  };

  // Ajustar estoque via RPC `ajustar_stock` (atualiza produto, movimento, venda e alertas)
  const handleAdjustStock = async (productId: string, delta: number) => {
    if (!session?.estabelecimentoId || !session?.userId) return;
    try {
      await adjustStockRpc(session.estabelecimentoId, session.userId, productId, delta);
      await syncFromSupabase(session.estabelecimentoId);
    } catch (err: any) {
      Alert.alert('Erro na movimentação', err?.message || 'Não foi possível ajustar o estoque.');
    }
  };

  // Resolver alerta
  const handleResolveAlert = async (alertId: string) => {
    if (!session?.estabelecimentoId || !session?.userId) return;
    try {
      await resolveAlertDb(session.estabelecimentoId, session.userId, alertId);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, resolved: true } : a))
      );
    } catch (err: any) {
      Alert.alert('Erro ao resolver alerta', err?.message);
    }
  };

  // Criar comunicado
  const handleCreateAnnouncement = async (item: Omit<Announcement, 'id'>) => {
    if (!session?.estabelecimentoId || !session?.userId) return;
    try {
      await createAnnouncementDb(session.estabelecimentoId, session.userId, item);
      await syncFromSupabase(session.estabelecimentoId);
    } catch (err: any) {
      Alert.alert('Erro ao publicar comunicado', err?.message);
    }
  };

  // Fixar comunicado
  const handleTogglePinAnnouncement = async (id: string) => {
    if (!session?.estabelecimentoId) return;
    const target = announcements.find((a) => a.id === id);
    if (!target) return;
    try {
      await togglePinAnnouncementDb(session.estabelecimentoId, id, !target.pinned);
      await syncFromSupabase(session.estabelecimentoId);
    } catch (err: any) {
      Alert.alert('Erro ao fixar comunicado', err?.message);
    }
  };

  // Salvar preferência de tema no Supabase
  const handleToggleTheme = async (mode: ThemeMode) => {
    setThemeMode(mode);
    if (session?.estabelecimentoId) {
      await supabase
        .from('preferencias_estabelecimento')
        .update({ tema: mode === 'light' ? 'claro' : 'escuro' })
        .eq('estabelecimento_id', session.estabelecimentoId);
    }
  };

  if (booting) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!session) {
    return (
      <>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <TelaLogin
          theme={theme}
          themeMode={themeMode}
          onToggleTheme={handleToggleTheme}
          onLoginSuccess={handleLoginSuccess}
        />
      </>
    );
  }

  const unresolvedAlertsCount = alerts.filter((a) => !a.resolved).length;
  const activeAnnouncementsCount = announcements.filter((c) => c.status === 'Ativo').length;
  const pinnedAnnouncement = announcements.find((c) => c.pinned && c.status === 'Ativo');

  return (
    <>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <AppLayout
        theme={theme}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        session={session}
        alertsCount={unresolvedAlertsCount}
        announcementsCount={activeAnnouncementsCount}
        pinnedAnnouncement={pinnedAnnouncement}
        onLogout={handleLogout}
      >
        {activeScreen === 'Inicio' && (
          <TelaInicio
            theme={theme}
            products={products}
            alerts={alerts}
            movements={movements}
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

        {activeScreen === 'Relatorios' && (
          <TelaRelatorios
            theme={theme}
            products={products}
            movements={movements}
          />
        )}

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
            onAddAnnouncement={handleCreateAnnouncement}
            onTogglePin={handleTogglePinAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
          />
        )}

        {activeScreen === 'Configuracoes' && (
          <TelaConfiguracoes
            theme={theme}
            themeMode={themeMode}
            onChangeTheme={handleToggleTheme}
            session={session}
            onUpdateSession={(updated) => setSession(updated)}
          />
        )}
      </AppLayout>
    </>
  );
}
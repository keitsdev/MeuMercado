import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { ScreenName, StoreSession, Announcement } from './types';

interface AppLayoutProps {
  theme: AppTheme;
  activeScreen: ScreenName;
  onSelectScreen: (screen: ScreenName) => void;
  session: StoreSession;
  alertsCount: number;
  announcementsCount: number;
  pinnedAnnouncement?: Announcement;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItem {
  key: ScreenName;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge?: number;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  theme,
  activeScreen,
  onSelectScreen,
  session,
  alertsCount,
  announcementsCount,
  pinnedAnnouncement,
  onLogout,
  children,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissedId, setBannerDismissedId] = useState<string | null>(null);

  
  const formatarDataHora = (data: Date) => {
    const meses = [
      'jan',
      'fev',
      'mar',
      'abr',
      'mai',
      'jun',
      'jul',
      'ago',
      'set',
      'out',
      'nov',
      'dez',
    ];
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = meses[data.getMonth()];
    const horas = String(data.getHours()).padStart(2, '0');
    const minutos = String(data.getMinutes()).padStart(2, '0');
    const segundos = String(data.getSeconds()).padStart(2, '0');
    return `${dia} de ${mes}., ${horas}:${minutos}:${segundos}`;
  };

  const [dataHoraAtual, setDataHoraAtual] = useState(() => formatarDataHora(new Date()));

  useEffect(() => {
    const timer = setInterval(() => {
      setDataHoraAtual(formatarDataHora(new Date()));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const navItems: NavItem[] = [
    { key: 'Inicio', label: 'Início', icon: 'grid-outline' },
    { key: 'Estoque', label: 'Estoque', icon: 'cube-outline' },
    { key: 'Escanear', label: 'Escanear', icon: 'barcode-outline' },
    { key: 'Relatorios', label: 'Relatórios', icon: 'bar-chart-outline' },
    {
      key: 'Alertas',
      label: 'Alertas',
      icon: 'notifications-outline',
      badge: alertsCount > 0 ? alertsCount : undefined,
    },
    {
      key: 'Comunicados',
      label: 'Comunicados',
      icon: 'megaphone-outline',
      badge: announcementsCount > 0 ? announcementsCount : undefined,
    },
    { key: 'Configuracoes', label: 'Configurações', icon: 'settings-outline' },
  ];

  const handleNavigate = (screen: ScreenName) => {
    onSelectScreen(screen);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <View style={[styles.sidebarInner, { backgroundColor: theme.sidebar, borderRightColor: theme.border }]}>
      <View style={[styles.brandBox, { borderBottomColor: theme.border }]}>
        <View style={[styles.logoIcon, { backgroundColor: theme.primary }]}>
          <Ionicons name="storefront" size={20} color={theme.primaryText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.brandName, { color: theme.text }]} numberOfLines={1}>
            {session.marketName}
          </Text>
          <Text style={[styles.brandSub, { color: theme.textSecondary }]} numberOfLines={1}>
            {session.neighborhood} • {session.managerName}
          </Text>
        </View>
      </View>

      
      <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
        {navItems.map((item) => {
          const isActive = activeScreen === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.navItem,
                {
                  backgroundColor: isActive ? theme.primary : 'transparent',
                },
              ]}
              onPress={() => handleNavigate(item.key)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={item.icon}
                size={20}
                color={isActive ? theme.primaryText : theme.textSecondary}
              />
              <Text
                style={[
                  styles.navLabel,
                  {
                    color: isActive ? theme.primaryText : theme.text,
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {item.label}
              </Text>

              {item.badge !== undefined && (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: isActive ? theme.primaryText : theme.danger,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: isActive ? theme.primary : '#FFFFFF' },
                    ]}
                  >
                    {item.badge}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      
      <View style={[styles.sidebarFooter, { borderTopColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: theme.border }]}
          onPress={onLogout}
        >
          <Ionicons name="log-out-outline" size={18} color={theme.danger} />
          <Text style={[styles.logoutText, { color: theme.danger }]}>Sair do Sistema</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const showPinnedBanner =
    pinnedAnnouncement && pinnedAnnouncement.id !== bannerDismissedId;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      {isDesktop && <View style={styles.desktopSidebar}>{renderSidebarContent()}</View>}

      <View style={styles.mainArea}>
        <View
          style={[
            styles.topbar,
            { backgroundColor: theme.card, borderBottomColor: theme.border },
          ]}
        >
          <View style={styles.topbarLeft}>
            {!isDesktop && (
              <TouchableOpacity
                style={[styles.menuBtn, { backgroundColor: theme.inputBg }]}
                onPress={() => setMobileMenuOpen(true)}
              >
                <Ionicons name="menu" size={22} color={theme.text} />
              </TouchableOpacity>
            )}
            <Text style={[styles.topbarTitle, { color: theme.text }]}>
              Meu Mercado <Text style={{ color: theme.primary }}>• Gestão</Text>
            </Text>
          </View>

          <View style={styles.topbarRight}>
            <View style={[styles.clockChip, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
              <Ionicons name="time-outline" size={15} color={theme.primary} />
              <Text style={[styles.clockText, { color: theme.textSecondary }]}>
                {dataHoraAtual}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.alertIconBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
              onPress={() => handleNavigate('Alertas')}
            >
              <Ionicons name="notifications-outline" size={18} color={theme.text} />
              {alertsCount > 0 && (
                <View style={[styles.dotBadge, { backgroundColor: theme.danger }]} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {showPinnedBanner && (
          <View style={[styles.pinnedBanner, { backgroundColor: theme.primary }]}>
            <View style={styles.pinnedLeft}>
              <Ionicons name="megaphone" size={16} color={theme.primaryText} />
              <Text style={[styles.pinnedText, { color: theme.primaryText }]} numberOfLines={1}>
                <Text style={{ fontWeight: '800' }}>{pinnedAnnouncement.title}: </Text>
                {pinnedAnnouncement.message}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setBannerDismissedId(pinnedAnnouncement.id)}>
              <Ionicons name="close" size={18} color={theme.primaryText} />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.contentWrapper}>{children}</View>
      </View>

      {!isDesktop && (
        <Modal
          visible={mobileMenuOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setMobileMenuOpen(false)}
        >
          <View style={styles.drawerOverlay}>
            <View style={styles.drawerContainer}>{renderSidebarContent()}</View>
            <TouchableOpacity
              style={styles.drawerBackdrop}
              onPress={() => setMobileMenuOpen(false)}
            />
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  desktopSidebar: {
    width: 250,
  },
  sidebarInner: {
    flex: 1,
    borderRightWidth: 1,
    justifyContent: 'space-between',
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    gap: 12,
  },
  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 15,
    fontWeight: '700',
  },
  brandSub: {
    fontSize: 11,
    marginTop: 2,
  },
  navList: {
    flex: 1,
    padding: 12,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 4,
    gap: 12,
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sidebarFooter: {
    padding: 14,
    borderTopWidth: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mainArea: {
    flex: 1,
  },
  topbar: {
    height: 60,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuBtn: {
    padding: 8,
    borderRadius: 8,
  },
  topbarTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  topbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clockChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  clockText: {
    fontSize: 12,
    fontWeight: '600',
  },
  alertIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  dotBadge: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 9,
    gap: 12,
  },
  pinnedLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pinnedText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  contentWrapper: {
    flex: 1,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  drawerContainer: {
    width: 260,
    height: '100%',
  },
  drawerBackdrop: {
    flex: 1,
  },
});
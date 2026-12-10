import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Product, AlertItem, ScreenName } from './types';
import { StockMovementItem } from './supabaseservices';

interface TelaInicioProps {
  theme: AppTheme;
  products: Product[];
  alerts: AlertItem[];
  movements?: StockMovementItem[];
  onNavigate: (screen: ScreenName) => void;
}

export const TelaInicio: React.FC<TelaInicioProps> = ({
  theme,
  products,
  alerts,
  movements = [],
  onNavigate,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  // Gera os últimos 15 dias reais e soma o faturamento de vendas (variation < 0) de cada dia
  const dailySales = useMemo(() => {
    const days: { key: string; label: string; fullDate: string; value: number }[] = [];
    const now = new Date();

    for (let i = 14; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const isoPrefix = d.toISOString().split('T')[0];
      const dayStr = String(d.getDate()).padStart(2, '0');
      const monthStr = String(d.getMonth() + 1).padStart(2, '0');

      const dayTotal = movements
        .filter((m) => m.variation < 0 && m.createdAt?.startsWith(isoPrefix))
        .reduce((sum, m) => sum + m.totalValue, 0);

      days.push({
        key: isoPrefix,
        label: dayStr,
        fullDate: `${dayStr}/${monthStr}`,
        value: dayTotal,
      });
    }
    return days;
  }, [movements]);

  const [selectedDayKey, setSelectedDayKey] = useState<string>('');

  const activeAlerts = alerts.filter((a) => !a.resolved);
  const lowStockCount = products.filter((p) => p.status !== 'Normal').length;

  const currentMonthPrefix = new Date().toISOString().slice(0, 7);
  const totalSalesMonth = movements
    .filter((m) => m.variation < 0 && m.createdAt?.startsWith(currentMonthPrefix))
    .reduce((acc, item) => acc + item.totalValue, 0);

  const maxChartValue = Math.max(1, ...dailySales.map((d) => d.value));
  const selectedDayObj =
    dailySales.find((d) => d.key === selectedDayKey) || dailySales[dailySales.length - 1];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Visão Geral</Text>
          <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
            Acompanhe estatísticas e o estoque real do seu mercado
          </Text>
        </View>

        <Pressable
          style={({ pressed, hovered }) => [
            styles.scanShortcut,
            {
              backgroundColor: theme.primary,
              opacity: hovered ? 0.92 : 1,
              transform: [{ scale: pressed ? 0.97 : hovered ? 1.02 : 1 }],
            },
          ]}
          onPress={() => onNavigate('Escanear')}
        >
          <Ionicons name="barcode-outline" size={18} color={theme.primaryText} />
          <Text style={[styles.scanShortcutText, { color: theme.primaryText }]}>
            Escanear Produto
          </Text>
        </Pressable>
      </View>

      <View style={[styles.kpiGrid, !isDesktop && { flexWrap: 'wrap' }]}>
        <Pressable
          style={({ pressed, hovered }) => [
            styles.kpiCard,
            {
              backgroundColor: hovered ? theme.cardElevated : theme.card,
              borderColor: hovered ? theme.primary : theme.border,
              transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
            },
            !isDesktop && { minWidth: '47%' },
          ]}
          onPress={() => onNavigate('Relatorios')}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>VENDAS DO MÊS</Text>
            <View style={[styles.iconPill, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Ionicons name="cash-outline" size={16} color={theme.success} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: theme.text }]}>
            R$ {totalSalesMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <Text style={[styles.kpiTrend, { color: theme.success }]}>Saídas registradas no mês</Text>
        </Pressable>

        <Pressable
          style={({ pressed, hovered }) => [
            styles.kpiCard,
            {
              backgroundColor: hovered ? theme.cardElevated : theme.card,
              borderColor: hovered ? theme.primary : theme.border,
              transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
            },
            !isDesktop && { minWidth: '47%' },
          ]}
          onPress={() => onNavigate('Estoque')}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>TOTAL DE PRODUTOS</Text>
            <View style={[styles.iconPill, { backgroundColor: 'rgba(124, 58, 237, 0.18)' }]}>
              <Ionicons name="cube-outline" size={16} color={theme.accentPurple} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: theme.text }]}>{products.length}</Text>
          <Text style={[styles.kpiTrend, { color: theme.textSecondary }]}>Itens cadastrados</Text>
        </Pressable>

        <Pressable
          style={({ pressed, hovered }) => [
            styles.kpiCard,
            {
              backgroundColor: hovered ? theme.cardElevated : theme.card,
              borderColor: hovered ? theme.primary : theme.border,
              transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
            },
            !isDesktop && { minWidth: '47%' },
          ]}
          onPress={() => onNavigate('Estoque')}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>ESTOQUE CRÍTICO</Text>
            <View style={[styles.iconPill, { backgroundColor: 'rgba(245, 158, 11, 0.18)' }]}>
              <Ionicons name="warning-outline" size={16} color={theme.warning} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: theme.warning }]}>{lowStockCount}</Text>
          <Text style={[styles.kpiTrend, { color: theme.textSecondary }]}>Toque para repor</Text>
        </Pressable>

        <Pressable
          style={({ pressed, hovered }) => [
            styles.kpiCard,
            {
              backgroundColor: hovered ? theme.cardElevated : theme.card,
              borderColor: hovered ? theme.primary : theme.border,
              transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
            },
            !isDesktop && { minWidth: '47%' },
          ]}
          onPress={() => onNavigate('Alertas')}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>ALERTAS ATIVOS</Text>
            <View style={[styles.iconPill, { backgroundColor: 'rgba(239, 68, 68, 0.18)' }]}>
              <Ionicons name="notifications-outline" size={16} color={theme.danger} />
            </View>
          </View>
          <Text style={[styles.kpiValue, { color: theme.danger }]}>{activeAlerts.length}</Text>
          <Text style={[styles.kpiTrend, { color: theme.textSecondary }]}>Pendentes de ação</Text>
        </Pressable>
      </View>

      <View style={[styles.bottomRow, !isDesktop && { flexDirection: 'column' }]}>
        <View
          style={[
            styles.chartCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1.6 },
          ]}
        >
          <View style={styles.chartHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Faturamento Diário (Últimos 15 dias)
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Toque em uma barra para ver o valor detalhado
              </Text>
            </View>

            {selectedDayObj && (
              <View
                style={[
                  styles.tooltipBadge,
                  { backgroundColor: theme.cardElevated, borderColor: theme.primary },
                ]}
              >
                <Text style={[styles.tooltipDay, { color: theme.textSecondary }]}>
                  Dia {selectedDayObj.fullDate}
                </Text>
                <Text style={[styles.tooltipVal, { color: theme.primary }]}>
                  R$ {selectedDayObj.value.toFixed(2).replace('.', ',')}
                </Text>
              </View>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.barsContainer}>
              {dailySales.map((item) => {
                const isSelected = selectedDayObj?.key === item.key;
                const heightPercent =
                  item.value > 0 ? Math.max(18, Math.round((item.value / maxChartValue) * 140)) : 12;

                return (
                  <Pressable
                    key={item.key}
                    style={({ hovered }) => [
                      styles.barColumn,
                      hovered && { transform: [{ scaleY: 1.04 }] },
                    ]}
                    onPress={() => setSelectedDayKey(item.key)}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: heightPercent,
                          backgroundColor: isSelected ? theme.primary : theme.accentPurple,
                          opacity: isSelected ? 1 : item.value > 0 ? 0.7 : 0.25,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.barLabel,
                        {
                          color: isSelected ? theme.primary : theme.textSecondary,
                          fontWeight: isSelected ? '700' : '400',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <View
          style={[
            styles.alertsCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1 },
          ]}
        >
          <View style={styles.alertsHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Alertas Recentes</Text>
            <Pressable onPress={() => onNavigate('Alertas')}>
              <Text style={[styles.seeAllText, { color: theme.primary }]}>Ver todos</Text>
            </Pressable>
          </View>

          <View style={{ gap: 10, marginTop: 12 }}>
            {activeAlerts.length === 0 ? (
              <View style={[styles.emptyAlerts, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <Ionicons name="checkmark-circle-outline" size={24} color={theme.success} />
                <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                  Nenhum alerta pendente no momento.
                </Text>
              </View>
            ) : (
              activeAlerts.slice(0, 4).map((alert) => {
                const badgeColor =
                  alert.type === 'Esgotado'
                    ? theme.danger
                    : alert.type === 'Vencimento'
                    ? theme.info
                    : theme.warning;

                return (
                  <Pressable
                    key={alert.id}
                    style={({ hovered }) => [
                      styles.alertRow,
                      {
                        backgroundColor: hovered ? theme.cardElevated : theme.inputBg,
                        borderColor: hovered ? theme.primary : theme.border,
                      },
                    ]}
                    onPress={() => onNavigate('Alertas')}
                  >
                    <View style={[styles.alertDot, { backgroundColor: badgeColor }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.alertTitle, { color: theme.text }]} numberOfLines={1}>
                        {alert.title}
                      </Text>
                      <Text style={[styles.alertDesc, { color: theme.textSecondary }]} numberOfLines={1}>
                        {alert.description}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
                  </Pressable>
                );
              })
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const webTransition = Platform.select({
  web: {
    transition: 'all 0.18s ease-in-out',
    cursor: 'pointer',
  } as any,
  default: {},
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, gap: 20 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  pageTitle: { fontSize: 22, fontWeight: '700' },
  pageSubtitle: { fontSize: 13, marginTop: 2 },
  scanShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    ...webTransition,
  },
  scanShortcutText: { fontSize: 13, fontWeight: '700' },
  kpiGrid: {
    flexDirection: 'row',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    ...webTransition,
  },
  kpiTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  iconPill: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiValue: { fontSize: 22, fontWeight: '700' },
  kpiTrend: { fontSize: 12 },
  bottomRow: {
    flexDirection: 'row',
    gap: 16,
  },
  chartCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 12, marginTop: 2 },
  tooltipBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'flex-end',
  },
  tooltipDay: { fontSize: 11 },
  tooltipVal: { fontSize: 14, fontWeight: '700' },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 170,
    gap: 12,
    paddingTop: 10,
  },
  barColumn: {
    alignItems: 'center',
    width: 24,
    gap: 6,
    ...webTransition,
  },
  barFill: {
    width: 16,
    borderRadius: 6,
  },
  barLabel: { fontSize: 10 },
  alertsCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  alertsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAllText: { fontSize: 13, fontWeight: '700' },
  emptyAlerts: {
    padding: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
    ...webTransition,
  },
  alertDot: { width: 8, height: 8, borderRadius: 4 },
  alertTitle: { fontSize: 13, fontWeight: '600' },
  alertDesc: { fontSize: 12, marginTop: 1 },
});
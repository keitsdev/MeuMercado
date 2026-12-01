import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Product, AlertItem, ScreenName } from './types';
import { DAILY_SALES_DATA } from './mockData';

interface TelaInicioProps {
  theme: AppTheme;
  products: Product[];
  alerts: AlertItem[];
  onNavigate: (screen: ScreenName) => void;
}

export const TelaInicio: React.FC<TelaInicioProps> = ({
  theme,
  products,
  alerts,
  onNavigate,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [selectedDay, setSelectedDay] = useState<string>('22');

  const activeAlerts = alerts.filter((a) => !a.resolved);
  const lowStockCount = products.filter((p) => p.status !== 'Normal').length;
  const totalSalesMonth = DAILY_SALES_DATA.reduce((acc, item) => acc + item.value, 0);
  const maxChartValue = Math.max(...DAILY_SALES_DATA.map((d) => d.value));

  const selectedDayObj =
    DAILY_SALES_DATA.find((d) => d.day === selectedDay) || DAILY_SALES_DATA[21];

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
            Acompanhe estatísticas e o estoque em tempo real
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.scanShortcut, { backgroundColor: theme.primary }]}
          onPress={() => onNavigate('Escanear')}
        >
          <Ionicons name="barcode-outline" size={18} color={theme.primaryText} />
          <Text style={[styles.scanShortcutText, { color: theme.primaryText }]}>
            Escanear Produto
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.kpiGrid, !isDesktop && { flexWrap: 'wrap' }]}>
        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: theme.card, borderColor: theme.border },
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
          <Text style={[styles.kpiTrend, { color: theme.success }]}>+12,4% vs mês anterior</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: theme.card, borderColor: theme.border },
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
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: theme.card, borderColor: theme.border },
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
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.kpiCard,
            { backgroundColor: theme.card, borderColor: theme.border },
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
        </TouchableOpacity>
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
                Faturamento Diário (Novembro)
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Toque em uma barra para ver o valor detalhado
              </Text>
            </View>

            <View
              style={[
                styles.tooltipBadge,
                { backgroundColor: theme.cardElevated, borderColor: theme.primary },
              ]}
            >
              <Text style={[styles.tooltipDay, { color: theme.textSecondary }]}>
                Dia {selectedDayObj.day}/11
              </Text>
              <Text style={[styles.tooltipVal, { color: theme.primary }]}>
                R$ {selectedDayObj.value.toFixed(2).replace('.', ',')}
              </Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.barsContainer}>
              {DAILY_SALES_DATA.map((item) => {
                const isSelected = item.day === selectedDay;
                const heightPercent = Math.max(12, Math.round((item.value / maxChartValue) * 140));

                return (
                  <TouchableOpacity
                    key={item.day}
                    style={styles.barColumn}
                    onPress={() => setSelectedDay(item.day)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: heightPercent,
                          backgroundColor: isSelected ? theme.primary : theme.accentPurple,
                          opacity: isSelected ? 1 : 0.65,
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
                      {item.day}
                    </Text>
                  </TouchableOpacity>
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
            <TouchableOpacity onPress={() => onNavigate('Alertas')}>
              <Text style={[styles.seeAllText, { color: theme.primary }]}>Ver todos</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 10, marginTop: 12 }}>
            {activeAlerts.slice(0, 4).map((alert) => {
              const badgeColor =
                alert.type === 'Esgotado'
                  ? theme.danger
                  : alert.type === 'Vencimento'
                  ? theme.info
                  : theme.warning;

              return (
                <TouchableOpacity
                  key={alert.id}
                  style={[
                    styles.alertRow,
                    { backgroundColor: theme.inputBg, borderColor: theme.border },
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
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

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
    gap: 8,
    paddingTop: 10,
  },
  barColumn: {
    alignItems: 'center',
    width: 22,
    gap: 6,
  },
  barFill: {
    width: 14,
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
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  alertDot: { width: 8, height: 8, borderRadius: 4 },
  alertTitle: { fontSize: 13, fontWeight: '600' },
  alertDesc: { fontSize: 12, marginTop: 1 },
});
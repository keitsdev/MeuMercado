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
import { RECENT_TRANSACTIONS } from './mockData';

interface TelaRelatoriosProps {
  theme: AppTheme;
}

const TOP_PRODUCTS = [
  { name: 'Arroz Tipo 1 (5kg)', sold: 142, revenue: 4103.8, share: 92 },
  { name: 'Leite Integral (1L)', sold: 210, revenue: 1320.9, share: 80 },
  { name: 'Feijão Carioca (1kg)', sold: 118, revenue: 1239.0, share: 68 },
  { name: 'Café Moído (500g)', sold: 64, revenue: 1139.2, share: 54 },
];

const LOW_PRODUCTS = [
  { name: 'Macarrão Espaguete (500g)', sold: 8, revenue: 52.0, share: 15 },
  { name: 'Iogurte Natural (170g)', sold: 14, revenue: 53.06, share: 22 },
  { name: 'Açúcar Cristal (1kg)', sold: 19, revenue: 104.31, share: 30 },
];

export const TelaRelatorios: React.FC<TelaRelatoriosProps> = ({ theme }) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');
  const [rankingTab, setRankingTab] = useState<'top' | 'low'>('top');

  const multiplier = period === '7d' ? 0.28 : period === '30d' ? 1 : 2.85;
  const grossRevenue = 9215.4 * multiplier;
  const estimatedProfit = 2840.2 * multiplier;
  const avgTicket = 54.85;

  const displayedRanking = rankingTab === 'top' ? TOP_PRODUCTS : LOW_PRODUCTS;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Relatórios & Vendas</Text>
          <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
            Análise financeira, giro de mercadorias e transações
          </Text>
        </View>

        <View style={[styles.periodGroup, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {[
            { key: '7d', label: '7 dias' },
            { key: '30d', label: '30 dias' },
            { key: '90d', label: '90 dias' },
          ].map((item) => {
            const active = period === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.periodBtn, active && { backgroundColor: theme.primary }]}
                onPress={() => setPeriod(item.key as '7d' | '30d' | '90d')}
              >
                <Text
                  style={[
                    styles.periodText,
                    { color: active ? theme.primaryText : theme.textSecondary },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.summaryRow, !isDesktop && { flexDirection: 'column' }]}>
        <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>RECEITA BRUTA</Text>
          <Text style={[styles.summaryValue, { color: theme.text }]}>
            R$ {grossRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <Text style={[styles.summaryHint, { color: theme.success }]}>+8,2% no período</Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>LUCRO ESTIMADO</Text>
          <Text style={[styles.summaryValue, { color: theme.success }]}>
            R$ {estimatedProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>Margem média de 30,8%</Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>TICKET MÉDIO</Text>
          <Text style={[styles.summaryValue, { color: theme.primary }]}>
            R$ {avgTicket.toFixed(2).replace('.', ',')}
          </Text>
          <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>Por cupom emitido</Text>
        </View>
      </View>

      <View style={[styles.mainGrid, !isDesktop && { flexDirection: 'column' }]}>
        <View
          style={[
            styles.panelCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1 },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: theme.text }]}>Desempenho de Produtos</Text>
            <View style={[styles.miniTabs, { backgroundColor: theme.inputBg }]}>
              <TouchableOpacity
                style={[styles.miniTab, rankingTab === 'top' && { backgroundColor: theme.primary }]}
                onPress={() => setRankingTab('top')}
              >
                <Text
                  style={[
                    styles.miniTabText,
                    { color: rankingTab === 'top' ? theme.primaryText : theme.textSecondary },
                  ]}
                >
                  Mais Vendidos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.miniTab, rankingTab === 'low' && { backgroundColor: theme.primary }]}
                onPress={() => setRankingTab('low')}
              >
                <Text
                  style={[
                    styles.miniTabText,
                    { color: rankingTab === 'low' ? theme.primaryText : theme.textSecondary },
                  ]}
                >
                  Menos Vendidos
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ gap: 14, marginTop: 14 }}>
            {displayedRanking.map((prod, idx) => (
              <View key={prod.name} style={{ gap: 6 }}>
                <View style={styles.rankInfoRow}>
                  <Text style={[styles.rankName, { color: theme.text }]}>
                    {idx + 1}. {prod.name}
                  </Text>
                  <Text style={[styles.rankMeta, { color: theme.textSecondary }]}>
                    {prod.sold} un. • R$ {prod.revenue.toFixed(2).replace('.', ',')}
                  </Text>
                </View>
                <View style={[styles.progressBg, { backgroundColor: theme.inputBg }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${prod.share}%`,
                        backgroundColor: rankingTab === 'top' ? theme.primary : theme.warning,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        <View
          style={[
            styles.panelCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1.2 },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: theme.text }]}>Transações Recentes</Text>
            <Ionicons name="receipt-outline" size={18} color={theme.textSecondary} />
          </View>

          <View style={{ gap: 10, marginTop: 14 }}>
            {RECENT_TRANSACTIONS.map((tx) => (
              <View
                key={tx.id}
                style={[
                  styles.txRow,
                  { backgroundColor: theme.inputBg, borderColor: theme.border },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.txCustomer, { color: theme.text }]}>{tx.customer}</Text>
                  <Text style={[styles.txItems, { color: theme.textSecondary }]} numberOfLines={1}>
                    {tx.items}
                  </Text>
                </View>

                <View style={[styles.payBadge, { backgroundColor: theme.cardElevated }]}>
                  <Text style={[styles.payBadgeText, { color: theme.primary }]}>
                    {tx.paymentMethod}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end', minWidth: 78 }}>
                  <Text style={[styles.txTotal, { color: theme.success }]}>
                    R$ {tx.total.toFixed(2).replace('.', ',')}
                  </Text>
                  <Text style={[styles.txDate, { color: theme.textSecondary }]}>{tx.date}</Text>
                </View>
              </View>
            ))}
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
  periodGroup: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  periodBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
  },
  periodText: { fontSize: 12, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', gap: 14 },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  summaryLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  summaryValue: { fontSize: 22, fontWeight: '700' },
  summaryHint: { fontSize: 12 },
  mainGrid: { flexDirection: 'row', gap: 16 },
  panelCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  panelTitle: { fontSize: 16, fontWeight: '700' },
  miniTabs: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 3,
  },
  miniTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  miniTabText: { fontSize: 11, fontWeight: '700' },
  rankInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rankName: { fontSize: 13, fontWeight: '600' },
  rankMeta: { fontSize: 12 },
  progressBg: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  txCustomer: { fontSize: 13, fontWeight: '700' },
  txItems: { fontSize: 12, marginTop: 2 },
  payBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  payBadgeText: { fontSize: 11, fontWeight: '700' },
  txTotal: { fontSize: 13, fontWeight: '700' },
  txDate: { fontSize: 11, marginTop: 2 },
});
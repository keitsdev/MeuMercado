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
import { Product } from './types';
import { StockMovementItem } from './supabaseservices';

interface TelaRelatoriosProps {
  theme: AppTheme;
  products: Product[];
  movements?: StockMovementItem[];
}

export const TelaRelatorios: React.FC<TelaRelatoriosProps> = ({
  theme,
  products,
  movements = [],
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');
  const [rankingTab, setRankingTab] = useState<'top' | 'low'>('top');

  const daysLimit = period === '7d' ? 7 : period === '30d' ? 30 : 90;

  // Filtra movimentações reais dentro do período selecionado
  const periodMovements = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysLimit);
    return movements.filter((m) => new Date(m.createdAt) >= cutoff);
  }, [movements, daysLimit]);

  const salesMovements = useMemo(
    () => periodMovements.filter((m) => m.variation < 0),
    [periodMovements]
  );

  // Receita Bruta, Lucro Estimado e Ticket Médio reais
  const { grossRevenue, estimatedProfit, avgTicket } = useMemo(() => {
    let gross = 0;
    let cost = 0;

    for (const m of salesMovements) {
      const qty = Math.abs(m.variation);
      const prod = products.find((p) => p.id === m.productId);
      const salePrice = prod ? prod.salePrice : m.unitPrice;
      const costPrice = prod ? prod.costPrice : salePrice * 0.65;

      gross += qty * salePrice;
      cost += qty * costPrice;
    }

    const profit = Math.max(0, gross - cost);
    const ticket = salesMovements.length > 0 ? gross / salesMovements.length : 0;

    return { grossRevenue: gross, estimatedProfit: profit, avgTicket: ticket };
  }, [salesMovements, products]);

  // Ranking real de produtos mais e menos vendidos
  const { topProducts, lowProducts } = useMemo(() => {
    const salesByProduct: Record<string, { name: string; sold: number; revenue: number }> = {};

    for (const p of products) {
      salesByProduct[p.id] = {
        name: `${p.name} (${p.weightVolume})`,
        sold: 0,
        revenue: 0,
      };
    }

    for (const m of salesMovements) {
      const qty = Math.abs(m.variation);
      if (!salesByProduct[m.productId]) {
        salesByProduct[m.productId] = {
          name: m.productName,
          sold: 0,
          revenue: 0,
        };
      }
      salesByProduct[m.productId].sold += qty;
      salesByProduct[m.productId].revenue += m.totalValue;
    }

    const list = Object.values(salesByProduct);
    const maxSold = Math.max(1, ...list.map((i) => i.sold));

    const sortedDesc = [...list]
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        share: item.sold > 0 ? Math.max(10, Math.round((item.sold / maxSold) * 100)) : 5,
      }));

    const sortedAsc = [...list]
      .sort((a, b) => a.sold - b.sold)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        share: item.sold > 0 ? Math.max(10, Math.round((item.sold / maxSold) * 100)) : 5,
      }));

    return { topProducts: sortedDesc, lowProducts: sortedAsc };
  }, [products, salesMovements]);

  const displayedRanking = rankingTab === 'top' ? topProducts : lowProducts;

  const formatDateTime = (iso: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    const day = String(d.getDate()).padStart(2, '0');
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    const hr = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${mon} ${hr}:${min}`;
  };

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
            Análise financeira e giro real de mercadorias do banco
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
              <Pressable
                key={item.key}
                style={({ pressed }) => [
                  styles.periodBtn,
                  active && { backgroundColor: theme.primary },
                  pressed && { opacity: 0.85 },
                ]}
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
              </Pressable>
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
          <Text style={[styles.summaryHint, { color: theme.success }]}>
            {salesMovements.length} vendas nos últimos {daysLimit} dias
          </Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>LUCRO ESTIMADO</Text>
          <Text style={[styles.summaryValue, { color: theme.success }]}>
            R$ {estimatedProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>
            Receita menos custo cadastrado
          </Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>TICKET MÉDIO</Text>
          <Text style={[styles.summaryValue, { color: theme.primary }]}>
            R$ {avgTicket.toFixed(2).replace('.', ',')}
          </Text>
          <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>Por movimentação de saída</Text>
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
              <Pressable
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
              </Pressable>
              <Pressable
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
              </Pressable>
            </View>
          </View>

          {displayedRanking.length === 0 ? (
            <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 18 }}>
              Cadastre produtos e registre vendas no Scanner para gerar o ranking.
            </Text>
          ) : (
            <View style={{ gap: 14, marginTop: 14 }}>
              {displayedRanking.map((prod, idx) => (
                <View key={`${prod.name}-${idx}`} style={{ gap: 6 }}>
                  <View style={styles.rankInfoRow}>
                    <Text style={[styles.rankName, { color: theme.text }]} numberOfLines={1}>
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
          )}
        </View>

        <View
          style={[
            styles.panelCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1.2 },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: theme.text }]}>Movimentações Recentes</Text>
            <Ionicons name="receipt-outline" size={18} color={theme.textSecondary} />
          </View>

          {periodMovements.length === 0 ? (
            <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 18 }}>
              Nenhuma entrada ou saída registrada neste período.
            </Text>
          ) : (
            <View style={{ gap: 10, marginTop: 14 }}>
              {periodMovements.slice(0, 8).map((tx) => {
                const isSale = tx.variation < 0;
                return (
                  <View
                    key={tx.id}
                    style={[
                      styles.txRow,
                      { backgroundColor: theme.inputBg, borderColor: theme.border },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.txCustomer, { color: theme.text }]} numberOfLines={1}>
                        {tx.productName}
                      </Text>
                      <Text style={[styles.txItems, { color: theme.textSecondary }]} numberOfLines={1}>
                        {tx.reason} ({tx.variation > 0 ? `+${tx.variation}` : tx.variation} un.)
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.payBadge,
                        { backgroundColor: isSale ? `${theme.success}22` : `${theme.info}22` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.payBadgeText,
                          { color: isSale ? theme.success : theme.info },
                        ]}
                      >
                        {isSale ? 'Saída' : 'Entrada'}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end', minWidth: 78 }}>
                      <Text
                        style={[
                          styles.txTotal,
                          { color: isSale ? theme.success : theme.text },
                        ]}
                      >
                        R$ {tx.totalValue.toFixed(2).replace('.', ',')}
                      </Text>
                      <Text style={[styles.txDate, { color: theme.textSecondary }]}>
                        {formatDateTime(tx.createdAt)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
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
    ...webTransition,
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
    ...webTransition,
  },
  miniTabText: { fontSize: 11, fontWeight: '700' },
  rankInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  rankName: { fontSize: 13, fontWeight: '600', flex: 1 },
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
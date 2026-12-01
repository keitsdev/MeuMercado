import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { AlertItem, ScreenName } from './types';

interface TelaAlertasProps {
  theme: AppTheme;
  alerts: AlertItem[];
  onResolveAlert: (id: string) => void;
  onResolveAll: () => void;
  onNavigate: (screen: ScreenName) => void;
}

export const TelaAlertas: React.FC<TelaAlertasProps> = ({
  theme,
  alerts,
  onResolveAlert,
  onResolveAll,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'Pendentes' | 'Resolvidos' | 'Todos'>('Pendentes');

  const pendingCount = alerts.filter((a) => !a.resolved).length;

  const filteredAlerts = alerts.filter((a) => {
    if (filter === 'Pendentes') return !a.resolved;
    if (filter === 'Resolvidos') return a.resolved;
    return true;
  });

  const getBadgeStyle = (type: AlertItem['type']) => {
    if (type === 'Esgotado') return { color: theme.danger, icon: 'alert-circle' as const };
    if (type === 'Vencimento') return { color: theme.info, icon: 'time' as const };
    return { color: theme.warning, icon: 'warning' as const };
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Central de Alertas</Text>
          <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
            {pendingCount} {pendingCount === 1 ? 'alerta pendente' : 'alertas pendentes'} de atenção
          </Text>
        </View>

        {pendingCount > 0 && (
          <TouchableOpacity
            style={[styles.resolveAllBtn, { backgroundColor: theme.cardElevated, borderColor: theme.primary }]}
            onPress={onResolveAll}
          >
            <Ionicons name="checkmark-done-outline" size={18} color={theme.primary} />
            <Text style={[styles.resolveAllText, { color: theme.primary }]}>
              Marcar todos como resolvidos
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterRow}>
        {(['Pendentes', 'Resolvidos', 'Todos'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.primary : theme.card,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
              onPress={() => setFilter(tab)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? theme.primaryText : theme.textSecondary },
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ gap: 12 }}>
        {filteredAlerts.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="checkmark-circle-outline" size={40} color={theme.success} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Tudo em ordem por aqui!</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Nenhum alerta encontrado neste filtro.
            </Text>
          </View>
        ) : (
          filteredAlerts.map((item) => {
            const badge = getBadgeStyle(item.type);
            return (
              <View
                key={item.id}
                style={[
                  styles.alertCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: item.resolved ? theme.border : badge.color,
                    opacity: item.resolved ? 0.65 : 1,
                  },
                ]}
              >
                <View style={[styles.iconCircle, { backgroundColor: `${badge.color}20` }]}>
                  <Ionicons name={badge.icon} size={22} color={badge.color} />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.titleLine}>
                    <View style={[styles.typeTag, { backgroundColor: `${badge.color}22` }]}>
                      <Text style={[styles.typeTagText, { color: badge.color }]}>{item.type}</Text>
                    </View>
                    <Text style={[styles.timeText, { color: theme.textSecondary }]}>
                      {item.timestamp}
                    </Text>
                  </View>

                  <Text style={[styles.alertTitle, { color: theme.text }]}>{item.title}</Text>
                  <Text style={[styles.alertDesc, { color: theme.textSecondary }]}>
                    {item.description}
                  </Text>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={[styles.actionLink, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                      onPress={() => onNavigate('Estoque')}
                    >
                      <Ionicons name="cube-outline" size={14} color={theme.text} />
                      <Text style={[styles.actionLinkText, { color: theme.text }]}>
                        Ver no Estoque
                      </Text>
                    </TouchableOpacity>

                    {!item.resolved && (
                      <TouchableOpacity
                        style={[styles.resolveBtn, { backgroundColor: theme.primary }]}
                        onPress={() => onResolveAlert(item.id)}
                      >
                        <Ionicons name="checkmark" size={14} color={theme.primaryText} />
                        <Text style={[styles.resolveBtnText, { color: theme.primaryText }]}>
                          Resolver
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, gap: 18 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  pageTitle: { fontSize: 22, fontWeight: '700' },
  pageSubtitle: { fontSize: 13, marginTop: 2 },
  resolveAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  resolveAllText: { fontSize: 12, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  emptyBox: {
    padding: 36,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13 },
  alertCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeTagText: { fontSize: 11, fontWeight: '700' },
  timeText: { fontSize: 11 },
  alertTitle: { fontSize: 15, fontWeight: '700' },
  alertDesc: { fontSize: 13, marginTop: 3 },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  actionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  actionLinkText: { fontSize: 12, fontWeight: '600' },
  resolveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
  },
  resolveBtnText: { fontSize: 12, fontWeight: '700' },
});
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { StoreSession, ThemeMode } from './types';

interface TelaConfiguracoesProps {
  theme: AppTheme;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  session: StoreSession;
  onUpdateSession: (updated: StoreSession) => void | Promise<void>;
}

export const TelaConfiguracoes: React.FC<TelaConfiguracoesProps> = ({
  theme,
  themeMode,
  onChangeTheme,
  session,
  onUpdateSession,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [marketName, setMarketName] = useState(session.marketName);
  const [neighborhood, setNeighborhood] = useState(session.neighborhood);
  const [managerName, setManagerName] = useState(session.managerName);
  const [email, setEmail] = useState(session.email);

  const [notifyLowStock, setNotifyLowStock] = useState(true);
  const [notifyExpiry, setNotifyExpiry] = useState(true);
  const [savedBanner, setSavedBanner] = useState(false);
  const [profileError, setProfileError] = useState('');

  const handleSaveProfile = async () => {
    if (!marketName.trim() || !managerName.trim()) return;
    setProfileError('');
    try {
      await onUpdateSession({
        marketName: marketName.trim(),
        neighborhood: neighborhood.trim() || 'Matriz',
        managerName: managerName.trim(),
        email: email.trim() || session.email,
        storeId: session.storeId,
        accessToken: session.accessToken,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (error) {
      setSavedBanner(false);
      setProfileError(error instanceof Error ? error.message : 'Não foi possível guardar o perfil.');
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Configurações</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
          Personalize a aparência do sistema, dados do estabelecimento e alertas
        </Text>
      </View>

      <View style={[styles.gridRow, !isDesktop && { flexDirection: 'column' }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1 },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="color-palette-outline" size={20} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Tema & Aparência</Text>
          </View>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Escolha a paleta de cores da interface
          </Text>

          <View style={{ gap: 12, marginTop: 14 }}>
            <TouchableOpacity
              style={[
                styles.themeOption,
                {
                  backgroundColor: '#120826',
                  borderColor: themeMode === 'dark' ? '#FFD000' : '#321E5C',
                  borderWidth: themeMode === 'dark' ? 2 : 1,
                },
              ]}
              onPress={() => onChangeTheme('dark')}
            >
              <View style={styles.swatchRow}>
                <View style={[styles.swatch, { backgroundColor: '#1D1038' }]} />
                <View style={[styles.swatch, { backgroundColor: '#FFD000' }]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>
                  Roxo Escuro (Padrão)
                </Text>
                <Text style={{ color: '#A89EC4', fontSize: 12 }}>
                  Alto contraste noturno com destaque dourado
                </Text>
              </View>
              {themeMode === 'dark' && (
                <Ionicons name="checkmark-circle" size={22} color="#FFD000" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOption,
                {
                  backgroundColor: '#EDE7F6',
                  borderColor: themeMode === 'light' ? '#6D28D9' : '#C4B5FD',
                  borderWidth: themeMode === 'light' ? 2 : 1,
                },
              ]}
              onPress={() => onChangeTheme('light')}
            >
              <View style={styles.swatchRow}>
                <View style={[styles.swatch, { backgroundColor: '#E1D5F5' }]} />
                <View style={[styles.swatch, { backgroundColor: '#6D28D9' }]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#241242', fontWeight: '700', fontSize: 14 }}>
                  Roxo-Claro (Lavanda)
                </Text>
                <Text style={{ color: '#5E4B82', fontSize: 12 }}>
                  Visual claro suave para ambientes iluminados
                </Text>
              </View>
              {themeMode === 'light' && (
                <Ionicons name="checkmark-circle" size={22} color="#6D28D9" />
              )}
            </TouchableOpacity>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <Text style={[styles.cardTitle, { color: theme.text, marginBottom: 10 }]}>
            Notificações Automáticas
          </Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>Alerta de estoque mínimo</Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Notificar quando um item atingir o limite mínimo
              </Text>
            </View>
            <Switch
              value={notifyLowStock}
              onValueChange={setNotifyLowStock}
              trackColor={{ false: theme.border, true: theme.primary }}
            />
          </View>

          <View style={[styles.switchRow, { marginTop: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>Aviso de vencimento</Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Alertar produtos com validade próxima (7 dias)
              </Text>
            </View>
            <Switch
              value={notifyExpiry}
              onValueChange={setNotifyExpiry}
              trackColor={{ false: theme.border, true: theme.primary }}
            />
          </View>
        </View>

        {/* Card Dados do Mercado e Gerente */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1 },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="storefront-outline" size={20} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Perfil do Estabelecimento</Text>
          </View>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Informações exibidas no menu lateral e nos relatórios
          </Text>

          <Text style={[styles.label, { color: theme.textSecondary }]}>NOME DO MERCADO</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            value={marketName}
            onChangeText={setMarketName}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>BAIRRO / UNIDADE</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            value={neighborhood}
            onChangeText={setNeighborhood}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>GERENTE RESPONSÁVEL</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            value={managerName}
            onChangeText={setManagerName}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>E-MAIL DE CONTATO</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            onPress={handleSaveProfile}
          >
            <Text style={[styles.saveBtnText, { color: theme.primaryText }]}>
              Salvar Dados do Mercado
            </Text>
          </TouchableOpacity>

          {savedBanner && (
            <View style={[styles.savedToast, { backgroundColor: theme.cardElevated, borderColor: theme.success }]}>
              <Ionicons name="checkmark-circle" size={18} color={theme.success} />
              <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>
                Informações atualizadas com sucesso!
              </Text>
            </View>
          )}
          {profileError ? (
            <Text style={[styles.cardSub, { color: theme.danger, marginTop: 12 }]}>{profileError}</Text>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, gap: 20 },
  pageTitle: { fontSize: 22, fontWeight: '700' },
  pageSubtitle: { fontSize: 13, marginTop: 2 },
  gridRow: { flexDirection: 'row', gap: 16 },
  card: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 12, marginTop: 4 },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 12,
  },
  swatchRow: { flexDirection: 'row', gap: 4 },
  swatch: { width: 18, height: 28, borderRadius: 5 },
  divider: { height: 1, marginVertical: 18 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTitle: { fontSize: 14, fontWeight: '600' },
  switchSub: { fontSize: 12, marginTop: 2 },
  label: { fontSize: 11, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  saveBtn: {
    height: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  saveBtnText: { fontSize: 14, fontWeight: '700' },
  savedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 14,
    gap: 8,
  },
});

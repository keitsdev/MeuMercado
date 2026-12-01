import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Announcement } from './types';

interface TelaComunicadosProps {
  theme: AppTheme;
  announcements: Announcement[];
  onAddAnnouncement: (item: Announcement) => void;
  onTogglePin: (id: string) => void;
  onDeleteAnnouncement: (id: string) => void;
}

export const TelaComunicados: React.FC<TelaComunicadosProps> = ({
  theme,
  announcements,
  onAddAnnouncement,
  onTogglePin,
  onDeleteAnnouncement,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [type, setType] = useState<Announcement['type']>('Promoção');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [pinned, setPinned] = useState(true);

  const handleCreate = () => {
    if (!title.trim() || !message.trim()) return;
    onAddAnnouncement({
      id: String(Date.now()),
      type,
      title: title.trim(),
      message: message.trim(),
      date: '30/11/2026',
      pinned,
      badgeText: badgeText.trim() || undefined,
      status: 'Ativo',
    });
    setTitle('');
    setMessage('');
    setBadgeText('');
    setModalVisible(false);
  };

  const getTypeColor = (t: Announcement['type']) => {
    if (t === 'Promoção') return theme.primary;
    if (t === 'Validade') return theme.warning;
    if (t === 'Aviso') return theme.danger;
    return theme.info;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Comunicados & Promoções</Text>
            <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
              Avisos internos para a equipe e destaques no banner superior
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.newBtn, { backgroundColor: theme.primary }]}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={19} color={theme.primaryText} />
            <Text style={[styles.newBtnText, { color: theme.primaryText }]}>Novo Comunicado</Text>
          </TouchableOpacity>
        </View>

        <View style={{ gap: 14 }}>
          {announcements.map((item) => {
            const accent = getTypeColor(item.type);
            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.card,
                    borderColor: item.pinned ? theme.primary : theme.border,
                  },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.tagsRow}>
                    <View style={[styles.typeBadge, { backgroundColor: `${accent}22` }]}>
                      <Text style={[styles.typeText, { color: accent }]}>{item.type}</Text>
                    </View>

                    {item.badgeText && (
                      <View style={[styles.promoTag, { backgroundColor: theme.primary }]}>
                        <Text style={[styles.promoTagText, { color: theme.primaryText }]}>
                          {item.badgeText}
                        </Text>
                      </View>
                    )}

                    {item.pinned && (
                      <View style={[styles.pinBadge, { backgroundColor: theme.cardElevated }]}>
                        <Ionicons name="pin" size={12} color={theme.primary} />
                        <Text style={[styles.pinText, { color: theme.primary }]}>Fixado no Topo</Text>
                      </View>
                    )}
                  </View>

                  <Text style={[styles.dateText, { color: theme.textSecondary }]}>{item.date}</Text>
                </View>

                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                <Text style={[styles.cardMessage, { color: theme.textSecondary }]}>
                  {item.message}
                </Text>

                <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
                  <TouchableOpacity
                    style={styles.footerAction}
                    onPress={() => onTogglePin(item.id)}
                  >
                    <Ionicons
                      name={item.pinned ? 'pin' : 'pin-outline'}
                      size={16}
                      color={item.pinned ? theme.primary : theme.textSecondary}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: item.pinned ? theme.primary : theme.textSecondary,
                      }}
                    >
                      {item.pinned ? 'Desafixar do banner' : 'Fixar no banner'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.footerAction}
                    onPress={() => onDeleteAnnouncement(item.id)}
                  >
                    <Ionicons name="trash-outline" size={16} color={theme.danger} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: theme.danger }}>
                      Excluir
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Publicar Comunicado</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>CATEGORIA</Text>
            <View style={styles.catRow}>
              {(['Promoção', 'Aviso', 'Validade', 'Informativo'] as const).map((cat) => {
                const active = type === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: active ? theme.primary : theme.inputBg,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                    onPress={() => setType(cat)}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? theme.primaryText : theme.textSecondary,
                      }}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>TÍTULO *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              value={title}
              onChangeText={setTitle}
              placeholder="Ex: Oferta Relâmpago de Hortifruti"
              placeholderTextColor={theme.textSecondary}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>MENSAGEM *</Text>
            <TextInput
              style={[
                styles.input,
                {
                  height: 84,
                  textAlignVertical: 'top',
                  paddingTop: 10,
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              value={message}
              onChangeText={setMessage}
              placeholder="Descreva os detalhes do aviso..."
              placeholderTextColor={theme.textSecondary}
              multiline
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              SELO DE DESTAQUE (OPCIONAL)
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              value={badgeText}
              onChangeText={setBadgeText}
              placeholder="Ex: 20% OFF ou URGENTE"
              placeholderTextColor={theme.textSecondary}
            />

            <TouchableOpacity
              style={styles.pinToggleRow}
              onPress={() => setPinned(!pinned)}
            >
              <Ionicons
                name={pinned ? 'checkbox' : 'square-outline'}
                size={20}
                color={theme.primary}
              />
              <Text style={{ color: theme.text, fontSize: 13 }}>
                Fixar no banner superior de todas as telas
              </Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: theme.border }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.publishBtn, { backgroundColor: theme.primary }]}
                onPress={handleCreate}
              >
                <Text style={{ color: theme.primaryText, fontWeight: '700' }}>Publicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  newBtnText: { fontSize: 13, fontWeight: '700' },
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  typeBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  typeText: { fontSize: 11, fontWeight: '700' },
  promoTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  promoTagText: { fontSize: 11, fontWeight: '700' },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  pinText: { fontSize: 11, fontWeight: '700' },
  dateText: { fontSize: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardMessage: { fontSize: 13, lineHeight: 19 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 18,
    paddingTop: 12,
    marginTop: 4,
    borderTopWidth: 1,
  },
  footerAction: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 450,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 11, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  pinToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  publishBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
  },
});
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Product } from './types';
import { buscarProdutoPorCodigoBarras } from '../barcodeService';

interface TelaEstoqueProps {
  theme: AppTheme;
  products: Product[];
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
}

export const TelaEstoque: React.FC<TelaEstoqueProps> = ({
  theme,
  products,
  onSaveProduct,
  onDeleteProduct,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Normal' | 'Baixo' | 'Esgotado'>('Todos');

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [weightVolume, setWeightVolume] = useState('');
  const [batch, setBatch] = useState('');
  const [expiry, setExpiry] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [lookingUpEan, setLookingUpEan] = useState(false);
  const [eanFeedback, setEanFeedback] = useState('');

  const filteredProducts = products.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.brand.toLowerCase().includes(search.toLowerCase()) ||
      item.batch.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'Todos' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openNewModal = () => {
    setEditingId(null);
    setName('');
    setBrand('');
    setWeightVolume('1un');
    setBatch('');
    setExpiry('30/12/2026');
    setStock('20');
    setMinStock('10');
    setCostPrice('5.00');
    setSalePrice('8.50');
    setEanFeedback('');
    setModalVisible(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setBrand(product.brand);
    setWeightVolume(product.weightVolume);
    setBatch(product.batch);
    setExpiry(product.expiry);
    setStock(String(product.stock));
    setMinStock(String(product.minStock));
    setCostPrice(String(product.costPrice));
    setSalePrice(String(product.salePrice));
    setEanFeedback('');
    setModalVisible(true);
  };

  const handleAutoFillFromBarcode = async () => {
    if (!batch.trim()) return;
    setLookingUpEan(true);
    setEanFeedback('');
    try {
      const found = await buscarProdutoPorCodigoBarras(batch.trim());
      if (found) {
        setName(found.nome);
        setBrand(found.marca);
        setWeightVolume(found.peso_volume);
        setEanFeedback(`Encontrado em ${found.categoria}!`);
      } else {
        setEanFeedback('Código não encontrado nas APIs. Preencha manualmente.');
      }
    } catch {
      setEanFeedback('Erro ao consultar código de barras.');
    } finally {
      setLookingUpEan(false);
    }
  };

  const handleConfirmSave = () => {
    if (!name.trim()) return;
    const parsedStock = Math.max(0, parseInt(stock, 10) || 0);
    const parsedMin = Math.max(1, parseInt(minStock, 10) || 10);
    const parsedCost = parseFloat(costPrice.replace(',', '.')) || 0;
    const parsedSale = parseFloat(salePrice.replace(',', '.')) || 0;

    const computedStatus: Product['status'] =
      parsedStock === 0 ? 'Esgotado' : parsedStock <= parsedMin ? 'Baixo' : 'Normal';

    onSaveProduct({
      id: editingId || String(Date.now()),
      name: name.trim(),
      brand: brand.trim() || 'Genérico',
      weightVolume: weightVolume.trim() || '1un',
      batch: batch.trim(),
      expiry: expiry.trim() || '31/12/2026',
      stock: parsedStock,
      minStock: parsedMin,
      costPrice: parsedCost,
      salePrice: parsedSale,
      status: computedStatus,
    });

    setModalVisible(false);
  };

  const getStatusColor = (status: Product['status']) => {
    if (status === 'Esgotado') return theme.danger;
    if (status === 'Baixo') return theme.warning;
    return theme.success;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Cabeçalho */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Controle de Estoque</Text>
            <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
              {products.length} produtos no banco • Toque em um item para editar
            </Text>
          </View>

          <Pressable
            style={({ pressed, hovered }) => [
              styles.addBtn,
              {
                backgroundColor: theme.primary,
                opacity: hovered ? 0.92 : 1,
                transform: [{ scale: pressed ? 0.97 : hovered ? 1.02 : 1 }],
              },
            ]}
            onPress={openNewModal}
          >
            <Ionicons name="add" size={19} color={theme.primaryText} />
            <Text style={[styles.addBtnText, { color: theme.primaryText }]}>Novo Produto</Text>
          </Pressable>
        </View>

        <View style={[styles.filterBar, !isDesktop && { flexDirection: 'column' }]}>
          <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="search-outline" size={18} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar por produto, marca ou código..."
              placeholderTextColor={theme.textSecondary}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
              </Pressable>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
            {(['Todos', 'Normal', 'Baixo', 'Esgotado'] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <Pressable
                  key={status}
                  style={({ pressed, hovered }) => [
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primary : hovered ? theme.cardElevated : theme.card,
                      borderColor: active || hovered ? theme.primary : theme.border,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                  onPress={() => setStatusFilter(status)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.primaryText : theme.textSecondary },
                    ]}
                  >
                    {status}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {filteredProducts.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="cube-outline" size={44} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Nenhum produto encontrado
            </Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Clique em "Novo Produto" ou use a aba "Escanear" para cadastrar itens reais no seu banco.
            </Text>
          </View>
        ) : (
          <View style={styles.listGrid}>
            {filteredProducts.map((item) => {
              const statusColor = getStatusColor(item.status);
              return (
                <Pressable
                  key={item.id}
                  style={({ pressed, hovered }) => [
                    styles.productCard,
                    {
                      backgroundColor: hovered ? theme.cardElevated : theme.card,
                      borderColor: hovered ? theme.primary : theme.border,
                      transform: [{ scale: pressed ? 0.99 : hovered ? 1.008 : 1 }],
                    },
                    isDesktop && { width: '48.8%' },
                  ]}
                  onPress={() => openEditModal(item)}
                >
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.productName, { color: theme.text }]}>
                        {item.name}{' '}
                        <Text style={{ color: theme.textSecondary, fontWeight: '400' }}>
                          ({item.weightVolume})
                        </Text>
                      </Text>
                      <Text style={[styles.productBrand, { color: theme.textSecondary }]}>
                        Marca: {item.brand} {item.batch ? `• EAN/Lote: ${item.batch}` : ''}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: `${statusColor}22`, borderColor: statusColor },
                      ]}
                    >
                      <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
                    </View>
                  </View>

                  <View style={[styles.divider, { backgroundColor: theme.border }]} />

                  <View style={styles.cardMetrics}>
                    <View>
                      <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>ESTOQUE</Text>
                      <Text style={[styles.metricValue, { color: statusColor }]}>
                        {item.stock} un. <Text style={{ fontSize: 11 }}>(mín. {item.minStock})</Text>
                      </Text>
                    </View>

                    <View>
                      <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>VALIDADE</Text>
                      <Text style={[styles.metricValue, { color: theme.text }]}>{item.expiry}</Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>PREÇO VENDA</Text>
                      <Text style={[styles.metricValue, { color: theme.primary }]}>
                        R$ {item.salePrice.toFixed(2).replace('.', ',')}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingId ? 'Editar Produto' : 'Cadastrar Novo Produto'}
              </Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                CÓDIGO DE BARRAS (EAN) OU LOTE
              </Text>
              <View style={styles.eanRow}>
                <TextInput
                  style={[
                    styles.modalInput,
                    { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                  ]}
                  value={batch}
                  onChangeText={setBatch}
                  placeholder="Digite o EAN e clique em Buscar"
                  placeholderTextColor={theme.textSecondary}
                />
                <Pressable
                  style={({ pressed, hovered }) => [
                    styles.eanLookupBtn,
                    {
                      backgroundColor: theme.primary,
                      opacity: hovered ? 0.9 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                  onPress={handleAutoFillFromBarcode}
                  disabled={lookingUpEan}
                >
                  {lookingUpEan ? (
                    <ActivityIndicator size="small" color={theme.primaryText} />
                  ) : (
                    <Text style={{ color: theme.primaryText, fontWeight: '700', fontSize: 12 }}>
                      Buscar API
                    </Text>
                  )}
                </Pressable>
              </View>
              {eanFeedback ? (
                <Text style={{ color: theme.primary, fontSize: 11, marginTop: 4, fontWeight: '600' }}>
                  {eanFeedback}
                </Text>
              ) : null}

              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>NOME DO PRODUTO *</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                value={name}
                onChangeText={setName}
                placeholder="Ex: Arroz Tipo 1"
                placeholderTextColor={theme.textSecondary}
              />

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>MARCA</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={brand}
                    onChangeText={setBrand}
                    placeholder="Ex: Camil"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>PESO / VOLUME</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={weightVolume}
                    onChangeText={setWeightVolume}
                    placeholder="Ex: 5kg"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>QTD. ATUAL</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={stock}
                    onChangeText={setStock}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>ESTOQUE MÍNIMO</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={minStock}
                    onChangeText={setMinStock}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>CUSTO (R$)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={costPrice}
                    onChangeText={setCostPrice}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>VENDA (R$)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={salePrice}
                    onChangeText={setSalePrice}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>VALIDADE</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                value={expiry}
                onChangeText={setExpiry}
                placeholder="DD/MM/AAAA"
                placeholderTextColor={theme.textSecondary}
              />
            </ScrollView>

            <View style={styles.modalActions}>
              {editingId && (
                <Pressable
                  style={({ pressed }) => [
                    styles.deleteBtn,
                    { borderColor: theme.danger, transform: [{ scale: pressed ? 0.95 : 1 }] },
                  ]}
                  onPress={() => {
                    onDeleteProduct(editingId);
                    setModalVisible(false);
                  }}
                >
                  <Ionicons name="trash-outline" size={18} color={theme.danger} />
                </Pressable>
              )}

              <Pressable
                style={({ pressed, hovered }) => [
                  styles.cancelBtn,
                  {
                    borderColor: theme.border,
                    backgroundColor: hovered ? theme.inputBg : 'transparent',
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancelar</Text>
              </Pressable>

              <Pressable
                style={({ pressed, hovered }) => [
                  styles.saveBtn,
                  {
                    backgroundColor: theme.primary,
                    opacity: hovered ? 0.92 : 1,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
                onPress={handleConfirmSave}
              >
                <Text style={{ color: theme.primaryText, fontWeight: '700' }}>Salvar no Banco</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    ...webTransition,
  },
  addBtnText: { fontSize: 13, fontWeight: '700' },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  filterChips: { gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    ...webTransition,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  emptyBox: {
    padding: 36,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  emptySubtitle: { fontSize: 13, textAlign: 'center', maxWidth: 380 },
  listGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  productCard: {
    width: '100%',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    ...webTransition,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  productName: { fontSize: 15, fontWeight: '700' },
  productBrand: { fontSize: 12, marginTop: 3 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  divider: { height: 1, width: '100%' },
  cardMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  metricValue: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 460,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 5,
  },
  eanRow: {
    flexDirection: 'row',
    gap: 8,
  },
  eanLookupBtn: {
    paddingHorizontal: 14,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    ...webTransition,
  },
  modalInput: {
    height: 42,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 18,
    gap: 10,
  },
  deleteBtn: {
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
    marginRight: 'auto',
    ...webTransition,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    ...webTransition,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9,
    ...webTransition,
  },
});
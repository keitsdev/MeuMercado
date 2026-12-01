import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Product } from './types';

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
    setWeightVolume('1kg');
    setBatch(`LT-2026-${Math.floor(100 + Math.random() * 899)}`);
    setExpiry('30/12/2026');
    setStock('20');
    setMinStock('10');
    setCostPrice('5.00');
    setSalePrice('8.50');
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
    setModalVisible(true);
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
      batch: batch.trim() || 'LT-2026-000',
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
              {products.length} produtos cadastrados • Toque em um item para editar
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: theme.primary }]}
            onPress={openNewModal}
          >
            <Ionicons name="add" size={19} color={theme.primaryText} />
            <Text style={[styles.addBtnText, { color: theme.primaryText }]}>Novo Produto</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.filterBar, !isDesktop && { flexDirection: 'column' }]}>
          <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="search-outline" size={18} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar por produto, marca ou lote..."
              placeholderTextColor={theme.textSecondary}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
            {(['Todos', 'Normal', 'Baixo', 'Esgotado'] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primary : theme.card,
                      borderColor: active ? theme.primary : theme.border,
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
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.listGrid}>
          {filteredProducts.map((item) => {
            const statusColor = getStatusColor(item.status);
            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.productCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                  isDesktop && { width: '48.8%' },
                ]}
                onPress={() => openEditModal(item)}
                activeOpacity={0.85}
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
                      Marca: {item.brand} • Lote: {item.batch}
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
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>


      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingId ? 'Editar Produto' : 'Cadastrar Novo Produto'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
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

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>LOTE</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={batch}
                    onChangeText={setBatch}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>VALIDADE</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    value={expiry}
                    onChangeText={setExpiry}
                    placeholder="DD/MM/AAAA"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              {editingId && (
                <TouchableOpacity
                  style={[styles.deleteBtn, { borderColor: theme.danger }]}
                  onPress={() => {
                    onDeleteProduct(editingId);
                    setModalVisible(false);
                  }}
                >
                  <Ionicons name="trash-outline" size={18} color={theme.danger} />
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: theme.border }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.primary }]}
                onPress={handleConfirmSave}
              >
                <Text style={{ color: theme.primaryText, fontWeight: '700' }}>Salvar Alterações</Text>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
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
  },
  chipText: { fontSize: 12, fontWeight: '700' },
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
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9,
  },
});
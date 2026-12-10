import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Product } from './types';
import { buscarProdutoPorCodigoBarras, ProdutoExterno } from '../barcodeService';

interface TelaEscanearProps {
  theme: AppTheme;
  products: Product[];
  onAdjustStock: (productId: string, delta: number) => void;
  onAddNewProduct?: (product: Product) => void;
}

export const TelaEscanear: React.FC<TelaEscanearProps> = ({
  theme,
  products,
  onAdjustStock,
  onAddNewProduct,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [permission, requestPermission] = useCameraPermissions();
  const [cameraActive, setCameraActive] = useState(false);
  const [scannedLock, setScannedLock] = useState(false);

  const [barcodeInput, setBarcodeInput] = useState('');
  const [loadingApi, setLoadingApi] = useState(false);
  const [matchedLocalId, setMatchedLocalId] = useState<string | null>(null);
  const [externalProduct, setExternalProduct] = useState<ProdutoExterno | null>(null);
  const [newSalePrice, setNewSalePrice] = useState('9.90');
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState('');

  const localProduct = products.find((p) => p.id === matchedLocalId) || null;

  const fetchFromExternalApis = async (code: string) => {
    setLoadingApi(true);
    setExternalProduct(null);
    setFeedback('');

    try {
      const found = await buscarProdutoPorCodigoBarras(code);

      if (found) {
        setExternalProduct(found);
      } else {
        setFeedback(`Código ${code} não encontrado nas bases externas. Preencha os dados para cadastrar.`);
        setExternalProduct({
          codigo_barras: code,
          nome: `Produto ${code.slice(-4)}`,
          marca: 'Genérico',
          peso_volume: '1un',
          categoria: 'Geral',
          imagem_url: '',
        });
      }
    } catch {
      setFeedback('Erro ao consultar as APIs de produtos. Verifique sua conexão.');
    } finally {
      setLoadingApi(false);
    }
  };

  const handleIdentifyBarcode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;

    setBarcodeInput(code);
    setFeedback('');
    setQuantity(1);

    // 1. Procura nos produtos reais já cadastrados no banco do estabelecimento
    const foundInStock = products.find(
      (p) => p.batch && p.batch.trim().toLowerCase() === code.toLowerCase()
    );

    if (foundInStock) {
      setMatchedLocalId(foundInStock.id);
      setExternalProduct(null);
      return;
    }

    // 2. Se não existir no estoque local, busca nas 4 APIs externas (Food, Beauty, Products, Pet)
    setMatchedLocalId(null);
    await fetchFromExternalApis(code);
  };

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (scannedLock) return;
    setScannedLock(true);
    setCameraActive(false);
    handleIdentifyBarcode(data);
    setTimeout(() => setScannedLock(false), 1500);
  };

  const handleOpenCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setFeedback('Permissão de câmera negada. Libere nas configurações do aparelho.');
        return;
      }
    }
    setScannedLock(false);
    setCameraActive(true);
  };

  const handleStockOperation = (type: 'in' | 'out') => {
    if (!localProduct) return;
    const delta = type === 'in' ? quantity : -quantity;
    onAdjustStock(localProduct.id, delta);
    setFeedback(
      type === 'in'
        ? `+${quantity} un. adicionadas ao estoque de ${localProduct.name}!`
        : `-${quantity} un. baixadas do estoque de ${localProduct.name}!`
    );
  };

  const handleRegisterExternalToStock = () => {
    if (!externalProduct || !onAddNewProduct) return;
    const price = parseFloat(newSalePrice.replace(',', '.')) || 9.9;
    const newId = String(Date.now());

    const created: Product = {
      id: newId,
      name: externalProduct.nome,
      brand: externalProduct.marca || 'Genérico',
      weightVolume: externalProduct.peso_volume || '1un',
      batch: externalProduct.codigo_barras,
      expiry: '31/12/2026',
      stock: quantity,
      minStock: 10,
      costPrice: Number((price * 0.65).toFixed(2)),
      salePrice: price,
      status: quantity <= 10 ? 'Baixo' : 'Normal',
    };

    onAddNewProduct(created);
    setExternalProduct(null);
    setFeedback(`"${created.name}" salvo no banco com ${quantity} un.!`);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Escanear Produto</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
          Leia ou digite o código de barras (Alimentos, Higiene, Limpeza ou Pet) para movimentar ou cadastrar no banco.
        </Text>
      </View>

      <View style={[styles.mainRow, !isDesktop && { flexDirection: 'column' }]}>
        <View
          style={[
            styles.scannerCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1 },
          ]}
        >
          {cameraActive ? (
            <View style={[styles.cameraBox, { borderColor: theme.primary }]}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{
                  barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'qr'],
                }}
                onBarcodeScanned={handleBarCodeScanned}
              />
              <View style={styles.cameraOverlay}>
                <View style={[styles.scanFrame, { borderColor: theme.primary }]} />
                <Pressable
                  style={({ pressed, hovered }) => [
                    styles.closeCamBtn,
                    {
                      backgroundColor: theme.danger,
                      opacity: hovered ? 0.9 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                  onPress={() => setCameraActive(false)}
                >
                  <Ionicons name="close" size={18} color="#FFF" />
                  <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>
                    Fechar Câmera
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={[styles.viewfinder, { backgroundColor: theme.inputBg, borderColor: theme.primary }]}>
              <Ionicons name="scan-outline" size={56} color={theme.primary} />
              <Text style={[styles.viewfinderText, { color: theme.textSecondary }]}>
                {Platform.OS === 'web'
                  ? 'Digite um código EAN-13 abaixo ou use a câmera no celular'
                  : 'Toque abaixo para abrir a câmera e ler o código de barras'}
              </Text>
              <Pressable
                style={({ pressed, hovered }) => [
                  styles.openCamBtn,
                  {
                    backgroundColor: theme.primary,
                    opacity: hovered ? 0.92 : 1,
                    transform: [{ scale: pressed ? 0.97 : hovered ? 1.02 : 1 }],
                  },
                ]}
                onPress={handleOpenCamera}
              >
                <Ionicons name="camera" size={18} color={theme.primaryText} />
                <Text style={{ color: theme.primaryText, fontWeight: '700', fontSize: 13 }}>
                  Abrir Câmera Leitora
                </Text>
              </Pressable>
            </View>
          )}

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            CÓDIGO DE BARRAS (EAN-13 / UPC)
          </Text>
          <View style={styles.codeInputRow}>
            <TextInput
              style={[
                styles.codeInput,
                { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
              ]}
              value={barcodeInput}
              onChangeText={setBarcodeInput}
              onSubmitEditing={() => handleIdentifyBarcode(barcodeInput)}
              placeholder="Ex: 7894900011517"
              placeholderTextColor={theme.textSecondary}
              keyboardType="numeric"
            />
            <Pressable
              style={({ pressed, hovered }) => [
                styles.searchCodeBtn,
                {
                  backgroundColor: theme.primary,
                  opacity: hovered ? 0.9 : 1,
                  transform: [{ scale: pressed ? 0.96 : hovered ? 1.02 : 1 }],
                },
              ]}
              onPress={() => handleIdentifyBarcode(barcodeInput)}
            >
              <Text style={{ color: theme.primaryText, fontWeight: '700' }}>Buscar</Text>
            </Pressable>
          </View>

          <Text style={[styles.label, { color: theme.textSecondary, marginTop: 14 }]}>
            TESTAR BUSCA NAS APIS POR CATEGORIA:
          </Text>
          <View style={styles.quickCodes}>
            {[
              { code: '7894900011517', label: 'Coca-Cola 2L (Bebidas)' },
              { code: '7891150036802', label: 'Dove Sabonete (Higiene)' },
              { code: '7891024135303', label: 'Colgate (Beleza/Higiene)' },
              { code: '7891000100103', label: 'Nestlé (Alimentos)' },
            ].map((sample) => (
              <Pressable
                key={sample.code}
                style={({ pressed, hovered }) => [
                  styles.sampleChip,
                  {
                    backgroundColor: hovered ? theme.cardElevated : theme.inputBg,
                    borderColor: hovered ? theme.primary : theme.border,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
                onPress={() => handleIdentifyBarcode(sample.code)}
              >
                <Ionicons name="barcode-outline" size={14} color={theme.primary} />
                <Text style={[styles.sampleText, { color: theme.text }]}>{sample.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Resultado da Identificação */}
        <View
          style={[
            styles.resultCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { flex: 1 },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Produto Identificado</Text>

          {loadingApi ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={{ color: theme.textSecondary, marginTop: 10, fontSize: 13 }}>
                Consultando Alimentos, Higiene, Limpeza e Pet...
              </Text>
            </View>
          ) : localProduct ? (
            <>
              <View style={[styles.productSummary, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <View style={styles.summaryTop}>
                  <View style={{ flex: 1 }}>
                    <View style={[styles.sourceBadge, { backgroundColor: `${theme.success}22` }]}>
                      <Text style={{ color: theme.success, fontSize: 10, fontWeight: '700' }}>
                        NO SEU ESTOQUE
                      </Text>
                    </View>
                    <Text style={[styles.prodName, { color: theme.text, marginTop: 6 }]}>
                      {localProduct.name} ({localProduct.weightVolume})
                    </Text>
                    <Text style={[styles.prodMeta, { color: theme.textSecondary }]}>
                      Marca: {localProduct.brand} • Código/Lote: {localProduct.batch}
                    </Text>
                  </View>
                  <Text style={[styles.prodPrice, { color: theme.primary }]}>
                    R$ {localProduct.salePrice.toFixed(2).replace('.', ',')}
                  </Text>
                </View>

                <View style={styles.stockStatusRow}>
                  <Text style={[styles.stockLabel, { color: theme.textSecondary }]}>
                    Saldo atual em estoque:
                  </Text>
                  <Text
                    style={[
                      styles.stockCount,
                      {
                        color:
                          localProduct.status === 'Esgotado'
                            ? theme.danger
                            : localProduct.status === 'Baixo'
                            ? theme.warning
                            : theme.success,
                      },
                    ]}
                  >
                    {localProduct.stock} unidades ({localProduct.status})
                  </Text>
                </View>
              </View>

              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 16 }]}>
                QUANTIDADE DA MOVIMENTAÇÃO
              </Text>
              <View style={styles.qtyControl}>
                <Pressable
                  style={({ pressed, hovered }) => [
                    styles.qtyBtn,
                    {
                      backgroundColor: hovered ? theme.cardElevated : theme.inputBg,
                      borderColor: hovered ? theme.primary : theme.border,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                  onPress={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  <Ionicons name="remove" size={20} color={theme.text} />
                </Pressable>
                <Text style={[styles.qtyValue, { color: theme.text }]}>{quantity}</Text>
                <Pressable
                  style={({ pressed, hovered }) => [
                    styles.qtyBtn,
                    {
                      backgroundColor: hovered ? theme.cardElevated : theme.inputBg,
                      borderColor: hovered ? theme.primary : theme.border,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                  onPress={() => setQuantity(quantity + 1)}
                >
                  <Ionicons name="add" size={20} color={theme.text} />
                </Pressable>
              </View>

              <View style={styles.actionButtons}>
                <Pressable
                  style={({ pressed, hovered }) => [
                    styles.opBtn,
                    {
                      backgroundColor: theme.success,
                      opacity: hovered ? 0.92 : 1,
                      transform: [{ scale: pressed ? 0.97 : hovered ? 1.01 : 1 }],
                    },
                  ]}
                  onPress={() => handleStockOperation('in')}
                >
                  <Ionicons name="arrow-down-circle-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.opBtnText}>Entrada (+ Estoque)</Text>
                </Pressable>

                <Pressable
                  style={({ pressed, hovered }) => [
                    styles.opBtn,
                    {
                      backgroundColor: theme.primary,
                      opacity: hovered ? 0.92 : 1,
                      transform: [{ scale: pressed ? 0.97 : hovered ? 1.01 : 1 }],
                    },
                  ]}
                  onPress={() => handleStockOperation('out')}
                >
                  <Ionicons name="cart-outline" size={20} color={theme.primaryText} />
                  <Text style={[styles.opBtnText, { color: theme.primaryText }]}>Saída (Venda)</Text>
                </Pressable>
              </View>
            </>
          ) : externalProduct ? (
            <>
              <View style={[styles.productSummary, { backgroundColor: theme.inputBg, borderColor: theme.primary }]}>
                <View style={[styles.sourceBadge, { backgroundColor: `${theme.info}22` }]}>
                  <Text style={{ color: theme.info, fontSize: 10, fontWeight: '700' }}>
                    {externalProduct.categoria.toUpperCase()} • NOVO NO MERCADO
                  </Text>
                </View>

                <Text style={[styles.prodName, { color: theme.text, marginTop: 6 }]}>
                  {externalProduct.nome} ({externalProduct.peso_volume})
                </Text>
                <Text style={[styles.prodMeta, { color: theme.textSecondary }]}>
                  Marca: {externalProduct.marca} • EAN: {externalProduct.codigo_barras}
                </Text>
              </View>

              <View style={styles.newProdRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>QTD. INICIAL</Text>
                  <View style={styles.qtyControl}>
                    <Pressable
                      style={({ pressed, hovered }) => [
                        styles.qtyBtn,
                        {
                          backgroundColor: hovered ? theme.cardElevated : theme.inputBg,
                          borderColor: hovered ? theme.primary : theme.border,
                          transform: [{ scale: pressed ? 0.94 : 1 }],
                        },
                      ]}
                      onPress={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      <Ionicons name="remove" size={18} color={theme.text} />
                    </Pressable>
                    <Text style={[styles.qtyValue, { color: theme.text }]}>{quantity}</Text>
                    <Pressable
                      style={({ pressed, hovered }) => [
                        styles.qtyBtn,
                        {
                          backgroundColor: hovered ? theme.cardElevated : theme.inputBg,
                          borderColor: hovered ? theme.primary : theme.border,
                          transform: [{ scale: pressed ? 0.94 : 1 }],
                        },
                      ]}
                      onPress={() => setQuantity(quantity + 1)}
                    >
                      <Ionicons name="add" size={18} color={theme.text} />
                    </Pressable>
                  </View>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>PREÇO VENDA (R$)</Text>
                  <TextInput
                    style={[
                      styles.codeInput,
                      { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                    ]}
                    value={newSalePrice}
                    onChangeText={setNewSalePrice}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <Pressable
                style={({ pressed, hovered }) => [
                  styles.opBtn,
                  {
                    backgroundColor: theme.primary,
                    marginTop: 18,
                    opacity: hovered ? 0.92 : 1,
                    transform: [{ scale: pressed ? 0.97 : hovered ? 1.01 : 1 }],
                  },
                ]}
                onPress={handleRegisterExternalToStock}
              >
                <Ionicons name="add-circle-outline" size={20} color={theme.primaryText} />
                <Text style={[styles.opBtnText, { color: theme.primaryText }]}>
                  Cadastrar Produto no Banco
                </Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.emptyStateBox}>
              <Ionicons name="barcode-outline" size={42} color={theme.textSecondary} />
              <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
                Escaneie ou digite um código de barras ao lado para consultar no seu estoque ou nas bases globais.
              </Text>
            </View>
          )}

          {feedback ? (
            <View style={[styles.feedbackBox, { backgroundColor: theme.cardElevated, borderColor: theme.primary }]}>
              <Ionicons name="checkmark-circle" size={18} color={theme.primary} />
              <Text style={[styles.feedbackText, { color: theme.text }]}>{feedback}</Text>
            </View>
          ) : null}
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
  pageTitle: { fontSize: 22, fontWeight: '700' },
  pageSubtitle: { fontSize: 13, marginTop: 2 },
  mainRow: { flexDirection: 'row', gap: 16 },
  scannerCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  cameraBox: {
    height: 230,
    borderRadius: 12,
    borderWidth: 2,
    overflow: 'hidden',
    marginBottom: 16,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  scanFrame: {
    width: '80%',
    height: 110,
    borderWidth: 2,
    borderRadius: 10,
    marginTop: 24,
  },
  closeCamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    ...webTransition,
  },
  viewfinder: {
    height: 190,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 10,
  },
  viewfinderText: { fontSize: 12, textAlign: 'center' },
  openCamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    ...webTransition,
  },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 6 },
  codeInputRow: { flexDirection: 'row', gap: 8 },
  codeInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  searchCodeBtn: {
    paddingHorizontal: 18,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    ...webTransition,
  },
  quickCodes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  sampleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    ...webTransition,
  },
  sampleText: { fontSize: 12, fontWeight: '600' },
  resultCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 14 },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateBox: {
    paddingVertical: 44,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyStateText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  productSummary: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  sourceBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  prodName: { fontSize: 16, fontWeight: '700' },
  prodMeta: { fontSize: 12, marginTop: 3 },
  prodPrice: { fontSize: 18, fontWeight: '700' },
  stockStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockLabel: { fontSize: 12 },
  stockCount: { fontSize: 13, fontWeight: '700' },
  newProdRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    ...webTransition,
  },
  qtyValue: { fontSize: 18, fontWeight: '700', minWidth: 26, textAlign: 'center' },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  opBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    ...webTransition,
  },
  opBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 16,
    gap: 8,
  },
  feedbackText: { flex: 1, fontSize: 13, fontWeight: '600' },
});
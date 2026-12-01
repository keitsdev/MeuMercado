import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { Product } from './types';

interface TelaEscanearProps {
  theme: AppTheme;
  products: Product[];
  onAdjustStock: (productId: string, delta: number) => void;
  onAddNewProduct?: (product: Product) => void;
}

interface ExternalProductInfo {
  barcode: string;
  name: string;
  brand: string;
  weightVolume: string;
}


const LOCAL_BARCODE_MAP: Record<string, string> = {
  '7891000100103': '1', // Arroz Tipo 1
  '7891000200201': '2', // Feijão Carioca
  '7891000300309': '4', // Açúcar Cristal
  '7891000400407': '5', // Café Moído
  '7891000500505': '6', // Macarrão Espaguete
};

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
  const [matchedLocalId, setMatchedLocalId] = useState<string | null>('4');
  const [externalProduct, setExternalProduct] = useState<ExternalProductInfo | null>(null);
  const [newSalePrice, setNewSalePrice] = useState('9.90');
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState('');

  const localProduct = products.find((p) => p.id === matchedLocalId) || null;

  const fetchFromOpenFoodFacts = async (code: string) => {
    setLoadingApi(true);
    setExternalProduct(null);
    setFeedback('');

    try {
      const response = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`
      );
      const data = await response.json();

      if (data.status === 1 && data.product) {
        const prod = data.product;
        const name =
          prod.product_name_pt ||
          prod.product_name ||
          prod.generic_name ||
          'Produto Identificado';
        const brand = prod.brands ? prod.brands.split(',')[0].trim() : 'Marca não informada';
        const weightVolume = prod.quantity || '1un';

        setExternalProduct({
          barcode: code,
          name,
          brand,
          weightVolume,
        });
      } else {
        setFeedback(`Código ${code} lido, mas não encontrado na base externa. Cadastre manualmente.`);
        setExternalProduct({
          barcode: code,
          name: `Produto ${code.slice(-4)}`,
          brand: 'Genérico',
          weightVolume: '1un',
        });
      }
    } catch {
      setFeedback('Erro ao consultar a API de produtos. Verifique sua conexão.');
    } finally {
      setLoadingApi(false);
    }
  };

  const handleIdentifyBarcode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;

    setBarcodeInput(code);
    setFeedback('');

    const mappedId = LOCAL_BARCODE_MAP[code];
    const foundInStock =
      products.find((p) => p.id === mappedId) ||
      products.find((p) => p.batch.toLowerCase() === code.toLowerCase());

    if (foundInStock) {
      setMatchedLocalId(foundInStock.id);
      setExternalProduct(null);
      return;
    }

    setMatchedLocalId(null);
    await fetchFromOpenFoodFacts(code);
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
      name: externalProduct.name,
      brand: externalProduct.brand,
      weightVolume: externalProduct.weightVolume,
      batch: externalProduct.barcode,
      expiry: '31/12/2026',
      stock: quantity,
      minStock: 10,
      costPrice: Number((price * 0.65).toFixed(2)),
      salePrice: price,
      status: quantity <= 10 ? 'Baixo' : 'Normal',
    };

    onAddNewProduct(created);
    setMatchedLocalId(newId);
    setExternalProduct(null);
    setFeedback(`"${created.name}" cadastrado no estoque com ${quantity} un.!`);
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
          Use a câmera do seu celular ou digite o código de barras do produto para identificar automaticamente!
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
                <TouchableOpacity
                  style={[styles.closeCamBtn, { backgroundColor: theme.danger }]}
                  onPress={() => setCameraActive(false)}
                >
                  <Ionicons name="close" size={18} color="#FFF" />
                  <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>
                    Fechar Câmera
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={[styles.viewfinder, { backgroundColor: theme.inputBg, borderColor: theme.primary }]}>
              <Ionicons name="scan-outline" size={56} color={theme.primary} />
              <Text style={[styles.viewfinderText, { color: theme.textSecondary }]}>
                {Platform.OS === 'web'
                  ? 'No navegador, digite um EAN-13 real ou use a câmera no Expo Go'
                  : 'Toque abaixo para abrir a câmera e ler o código de barras'}
              </Text>
              <TouchableOpacity
                style={[styles.openCamBtn, { backgroundColor: theme.primary }]}
                onPress={handleOpenCamera}
              >
                <Ionicons name="camera" size={18} color={theme.primaryText} />
                <Text style={{ color: theme.primaryText, fontWeight: '700', fontSize: 13 }}>
                  Abrir Câmera Leitora
                </Text>
              </TouchableOpacity>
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
              placeholder="Ex: 7894900011517 (Coca-Cola)"
              placeholderTextColor={theme.textSecondary}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[styles.searchCodeBtn, { backgroundColor: theme.primary }]}
              onPress={() => handleIdentifyBarcode(barcodeInput)}
            >
              <Text style={{ color: theme.primaryText, fontWeight: '700' }}>Buscar</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.label, { color: theme.textSecondary, marginTop: 14 }]}>
            TESTAR CÓDIGOS REAIS (API) & ESTOQUE:
          </Text>
          <View style={styles.quickCodes}>
            {[
              { code: '7894900011517', label: 'Coca-Cola 2L (API)' },
              { code: '7891000100103', label: 'Arroz Camil (Estoque)' },
              { code: '7891910000197', label: 'Açúcar União (API)' },
              { code: '7891000300309', label: 'Açúcar Crítico (Local)' },
            ].map((sample) => (
              <TouchableOpacity
                key={sample.code}
                style={[styles.sampleChip, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                onPress={() => handleIdentifyBarcode(sample.code)}
              >
                <Ionicons name="barcode-outline" size={14} color={theme.primary} />
                <Text style={[styles.sampleText, { color: theme.text }]}>{sample.label}</Text>
              </TouchableOpacity>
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
                Consultando base global de códigos de barras...
              </Text>
            </View>
          ) : localProduct ? (
            <>
              <View style={[styles.productSummary, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <View style={styles.summaryTop}>
                  <View style={{ flex: 1 }}>
                    <View style={[styles.sourceBadge, { backgroundColor: `${theme.success}22` }]}>
                      <Text style={{ color: theme.success, fontSize: 10, fontWeight: '700' }}>
                        CADASTRADO NO ESTOQUE
                      </Text>
                    </View>
                    <Text style={[styles.prodName, { color: theme.text, marginTop: 6 }]}>
                      {localProduct.name} ({localProduct.weightVolume})
                    </Text>
                    <Text style={[styles.prodMeta, { color: theme.textSecondary }]}>
                      Marca: {localProduct.brand} • Lote/EAN: {localProduct.batch}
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
                <TouchableOpacity
                  style={[styles.qtyBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                  onPress={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  <Ionicons name="remove" size={20} color={theme.text} />
                </TouchableOpacity>
                <Text style={[styles.qtyValue, { color: theme.text }]}>{quantity}</Text>
                <TouchableOpacity
                  style={[styles.qtyBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                  onPress={() => setQuantity(quantity + 1)}
                >
                  <Ionicons name="add" size={20} color={theme.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.opBtn, { backgroundColor: theme.success }]}
                  onPress={() => handleStockOperation('in')}
                >
                  <Ionicons name="arrow-down-circle-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.opBtnText}>Entrada (+ Estoque)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.opBtn, { backgroundColor: theme.primary }]}
                  onPress={() => handleStockOperation('out')}
                >
                  <Ionicons name="cart-outline" size={20} color={theme.primaryText} />
                  <Text style={[styles.opBtnText, { color: theme.primaryText }]}>Saída (Venda)</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : externalProduct ? (
            <>
              <View style={[styles.productSummary, { backgroundColor: theme.inputBg, borderColor: theme.primary }]}>
                <View style={[styles.sourceBadge, { backgroundColor: `${theme.info}22` }]}>
                  <Text style={{ color: theme.info, fontSize: 10, fontWeight: '700' }}>
                    IDENTIFICADO VIA API • NOVO NO MERCADO
                  </Text>
                </View>

                <Text style={[styles.prodName, { color: theme.text, marginTop: 6 }]}>
                  {externalProduct.name} ({externalProduct.weightVolume})
                </Text>
                <Text style={[styles.prodMeta, { color: theme.textSecondary }]}>
                  Marca: {externalProduct.brand} • EAN: {externalProduct.barcode}
                </Text>
              </View>

              <View style={styles.newProdRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>QTD. INICIAL</Text>
                  <View style={styles.qtyControl}>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                      onPress={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      <Ionicons name="remove" size={18} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={[styles.qtyValue, { color: theme.text }]}>{quantity}</Text>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                      onPress={() => setQuantity(quantity + 1)}
                    >
                      <Ionicons name="add" size={18} color={theme.text} />
                    </TouchableOpacity>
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

              <TouchableOpacity
                style={[styles.opBtn, { backgroundColor: theme.primary, marginTop: 18 }]}
                onPress={handleRegisterExternalToStock}
              >
                <Ionicons name="add-circle-outline" size={20} color={theme.primaryText} />
                <Text style={[styles.opBtnText, { color: theme.primaryText }]}>
                  Cadastrar Produto no Estoque
                </Text>
              </TouchableOpacity>
            </>
          ) : null}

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
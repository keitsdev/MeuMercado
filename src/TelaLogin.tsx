import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from './temas';
import { StoreSession, ThemeMode } from './types';
import { supabase } from './supabase';
import { fetchUserSession } from './supabaseservices';

interface TelaLoginProps {
  theme: AppTheme;
  themeMode: ThemeMode;
  onToggleTheme: (mode: ThemeMode) => void;
  onLoginSuccess: (session: StoreSession) => void;
}

export const TelaLogin: React.FC<TelaLoginProps> = ({
  theme,
  themeMode,
  onToggleTheme,
  onLoginSuccess,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [marketName, setMarketName] = useState('Supermercado Bom Preço');
  const [neighborhood, setNeighborhood] = useState('Centro');
  const [managerName, setManagerName] = useState('Carlos Mendes');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Preencha o e-mail e a senha para continuar.');
      return;
    }

    setLoading(true);
    try {
      if (isRegisterMode) {
        if (!marketName.trim() || !managerName.trim()) {
          setErrorMsg('Informe o nome do mercado e do gerente.');
          setLoading(false);
          return;
        }

        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              market_name: marketName.trim(),
              neighborhood: neighborhood.trim() || 'Matriz',
              manager_name: managerName.trim(),
            },
          },
        });

        if (signUpError) throw signUpError;
        if (!signUpData.user) {
          throw new Error('Verifique seu e-mail para confirmar o cadastro.');
        }

        // Quando a confirmação de e-mail está ativa no Supabase, signUpData.session vem null
        if (!signUpData.session) {
          setSuccessMsg(
            'Cadastro realizado! Enviamos um link de confirmação para o seu e-mail. Confirme-o e faça login abaixo.'
          );
          setIsRegisterMode(false);
          setLoading(false);
          return;
        }

        const { error: rpcError } = await supabase.rpc('cadastrar_novo_estabelecimento', {
          p_nome_mercado: marketName.trim(),
          p_bairro: neighborhood.trim() || 'Matriz',
          p_nome_gerente: managerName.trim(),
          p_email: email.trim(),
        });

        if (rpcError) throw rpcError;

        const sessionData = await fetchUserSession(signUpData.user.id);
        if (sessionData) {
          onLoginSuccess(sessionData);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
        if (!data.user) throw new Error('Não foi possível iniciar a sessão.');

        let sessionData = await fetchUserSession(data.user.id);

        // Fallback: se o usuário acabou de confirmar o e-mail e ainda não tem estabelecimento no banco, cria agora
        if (!sessionData) {
          const meta = data.user.user_metadata || {};
          const { error: rpcError } = await supabase.rpc('cadastrar_novo_estabelecimento', {
            p_nome_mercado: meta.market_name || 'Meu Mercado',
            p_bairro: meta.neighborhood || 'Matriz',
            p_nome_gerente: meta.manager_name || 'Gerente',
            p_email: data.user.email || email.trim(),
          });

          if (rpcError) throw rpcError;

          sessionData = await fetchUserSession(data.user.id);
        }

        if (!sessionData) {
          throw new Error('Perfil do estabelecimento não encontrado para este usuário.');
        }

        onLoginSuccess(sessionData);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao autenticar no Supabase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.headerRow}>
            <View style={[styles.brandBadge, { backgroundColor: theme.primary }]}>
              <Ionicons name="storefront" size={24} color={theme.primaryText} />
            </View>
            <View style={styles.themeSwitcher}>
              <TouchableOpacity
                style={[
                  styles.themeChip,
                  {
                    backgroundColor: themeMode === 'dark' ? theme.primary : theme.inputBg,
                    borderColor: theme.border,
                  },
                ]}
                onPress={() => onToggleTheme('dark')}
              >
                <Ionicons
                  name="moon"
                  size={14}
                  color={themeMode === 'dark' ? theme.primaryText : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.themeChipText,
                    { color: themeMode === 'dark' ? theme.primaryText : theme.textSecondary },
                  ]}
                >
                  Escuro
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.themeChip,
                  {
                    backgroundColor: themeMode === 'light' ? theme.primary : theme.inputBg,
                    borderColor: theme.border,
                  },
                ]}
                onPress={() => onToggleTheme('light')}
              >
                <Ionicons
                  name="sunny"
                  size={14}
                  color={themeMode === 'light' ? theme.primaryText : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.themeChipText,
                    { color: themeMode === 'light' ? theme.primaryText : theme.textSecondary },
                  ]}
                >
                  Claro
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>Meu Mercado</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {isRegisterMode
              ? 'Crie a conta do seu estabelecimento no Supabase.'
              : 'Acesse o painel de gestão de estoque e relatórios.'}
          </Text>

          {errorMsg ? (
            <View style={[styles.errorBox, { backgroundColor: `${theme.danger}22`, borderColor: theme.danger }]}>
              <Ionicons name="alert-circle" size={16} color={theme.danger} />
              <Text style={[styles.errorText, { color: theme.danger }]}>{errorMsg}</Text>
            </View>
          ) : null}

          {successMsg ? (
            <View style={[styles.errorBox, { backgroundColor: `${theme.success}22`, borderColor: theme.success }]}>
              <Ionicons name="checkmark-circle" size={16} color={theme.success} />
              <Text style={[styles.errorText, { color: theme.success }]}>{successMsg}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            {isRegisterMode && (
              <>
                <Text style={[styles.label, { color: theme.textSecondary }]}>NOME DO MERCADO</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Ionicons name="business-outline" size={18} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={marketName}
                    onChangeText={setMarketName}
                    placeholder="Ex: Mercado Central"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>

                <Text style={[styles.label, { color: theme.textSecondary }]}>BAIRRO / UNIDADE</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Ionicons name="location-outline" size={18} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={neighborhood}
                    onChangeText={setNeighborhood}
                    placeholder="Ex: Centro"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>

                <Text style={[styles.label, { color: theme.textSecondary }]}>NOME DO GERENTE</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Ionicons name="person-outline" size={18} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={managerName}
                    onChangeText={setManagerName}
                    placeholder="Seu nome completo"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </>
            )}

            <Text style={[styles.label, { color: theme.textSecondary }]}>E-MAIL DE ACESSO</Text>
            <View style={[styles.inputWrapper, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
              <Ionicons name="mail-outline" size={18} color={theme.textSecondary} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="gerente@mercado.com.br"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>SENHA</Text>
            <View style={[styles.inputWrapper, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={theme.textSecondary} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                placeholderTextColor={theme.textSecondary}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: theme.primary, opacity: loading ? 0.7 : 1 }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={theme.primaryText} />
              ) : (
                <>
                  <Text style={[styles.loginButtonText, { color: theme.primaryText }]}>
                    {isRegisterMode ? 'Criar Conta e Entrar' : 'Entrar no Painel'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color={theme.primaryText} />
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchModeBtn}
              onPress={() => {
                setErrorMsg('');
                setSuccessMsg('');
                setIsRegisterMode(!isRegisterMode);
              }}
            >
              <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '700' }}>
                {isRegisterMode
                  ? 'Já tenho conta • Fazer Login'
                  : 'Primeiro acesso? Cadastrar Estabelecimento'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  brandBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeSwitcher: { flexDirection: 'row', gap: 8 },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 5,
  },
  themeChipText: { fontSize: 12, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 18 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    gap: 8,
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: '600' },
  form: { gap: 10 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 2 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14 },
  loginButton: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  loginButtonText: { fontSize: 15, fontWeight: '700' },
  switchModeBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
});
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
import { AppSnapshot, authenticate } from './api';

interface TelaLoginProps {
  theme: AppTheme;
  themeMode: ThemeMode;
  onToggleTheme: (mode: ThemeMode) => void;
  onLogin: (session: StoreSession, snapshot?: AppSnapshot) => void;
}

export const TelaLogin: React.FC<TelaLoginProps> = ({
  theme,
  themeMode,
  onToggleTheme,
  onLogin,
}) => {
  const [loginMode, setLoginMode] = useState<'demo' | 'custom'>('custom');
  const [accountMode, setAccountMode] = useState<'register' | 'login'>('register');
  const [submitting, setSubmitting] = useState(false);

  const [username, setUsername] = useState('gerente');
  const [password, setPassword] = useState('1234');

  const [marketName, setMarketName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [managerName, setManagerName] = useState('');
  const [email, setEmail] = useState('');
  const [customPassword, setCustomPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (submitting) return;
    if (loginMode === 'demo') {
      if (!username.trim() || !password.trim()) {
        setError('Preencha usuário e senha.');
        return;
      }
      setError('');
      onLogin({
        marketName: 'Mercado São Jorge',
        neighborhood: 'Vila Operária',
        managerName: username.trim() === 'gerente' ? 'Gerente' : username.trim(),
        email: `${username.trim().toLowerCase().replace(/\s+/g, '.')}@saojorge.com`,
        isDemo: true,
      });
      return;
    }

    if (!email.trim() || !customPassword.trim() || (accountMode === 'register' && (!marketName.trim() || !managerName.trim()))) {
      setError(accountMode === 'register'
        ? 'Preencha o nome do mercado, o nome do gerente, o e-mail e a palavra-passe.'
        : 'Preencha o e-mail e a palavra-passe.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const snapshot = await authenticate(accountMode, {
        marketName: marketName.trim(),
        neighborhood: neighborhood.trim(),
        managerName: managerName.trim(),
        email: email.trim(),
        password: customPassword,
      });
      onLogin(snapshot.session, snapshot);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Não foi possível autenticar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={styles.topThemeBar}>
        <TouchableOpacity
          style={[styles.themeChip, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={() => onToggleTheme(themeMode === 'dark' ? 'light' : 'dark')}
        >
          <Ionicons
            name={themeMode === 'dark' ? 'color-palette-outline' : 'moon-outline'}
            size={16}
            color={theme.primary}
          />
          <Text style={[styles.themeChipText, { color: theme.text }]}>
            {themeMode === 'dark' ? 'Mudar para Roxo-Claro' : 'Mudar para Roxo Escuro'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.cardWrapper, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Logo */}
          <View style={[styles.logoBox, { backgroundColor: theme.primary }]}>
            <Ionicons name="storefront" size={30} color={theme.primaryText} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>Meu Mercado</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Gestão do seu negócio mais simples e eficiente do que nunca.
          </Text>

          <View style={[styles.tabRow, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <TouchableOpacity
              style={[
                styles.tabBtn,
                loginMode === 'custom' && { backgroundColor: theme.primary },
              ]}
              onPress={() => {
                setLoginMode('custom');
                setError('');
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: loginMode === 'custom' ? theme.primaryText : theme.textSecondary },
                ]}
              >
                Meu Mercado
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                loginMode === 'demo' && { backgroundColor: theme.primary },
              ]}
              onPress={() => {
                setLoginMode('demo');
                setError('');
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: loginMode === 'demo' ? theme.primaryText : theme.textSecondary },
                ]}
              >
                Acesso Demo
              </Text>
            </TouchableOpacity>
          </View>

          {loginMode === 'custom' ? (
            <View style={styles.form}>
              <View style={[styles.tabRow, { backgroundColor: theme.inputBg, borderColor: theme.border, marginBottom: 14 }]}>
                {(['register', 'login'] as const).map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.tabBtn, accountMode === mode && { backgroundColor: theme.primary }]}
                    onPress={() => { setAccountMode(mode); setError(''); }}
                  >
                    <Text style={[styles.tabText, { color: accountMode === mode ? theme.primaryText : theme.textSecondary }]}>
                      {mode === 'register' ? 'Criar conta' : 'Entrar'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {accountMode === 'register' && <>
                <Text style={[styles.label, { color: theme.textSecondary }]}>NOME DO MERCADO *</Text>
                <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Ionicons name="storefront-outline" size={18} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={marketName}
                    onChangeText={setMarketName}
                    placeholder="Ex: Supermercado Boa Vista"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>

                <Text style={[styles.label, { color: theme.textSecondary, marginTop: 12 }]}>BAIRRO / UNIDADE</Text>
                <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Ionicons name="location-outline" size={18} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={neighborhood}
                    onChangeText={setNeighborhood}
                    placeholder="Ex: Centro"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>

                <Text style={[styles.label, { color: theme.textSecondary, marginTop: 12 }]}>NOME DO GERENTE *</Text>
                <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Ionicons name="person-outline" size={18} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={managerName}
                    onChangeText={setManagerName}
                    placeholder="Ex: João Silva"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </>}

              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 12 }]}>
                E-MAIL {accountMode === 'register' ? 'CORPORATIVO' : 'DA CONTA'} *
              </Text>
              <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <Ionicons name="mail-outline" size={18} color={theme.textSecondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="joao@seumercado.com"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 12 }]}>PALAVRA-PASSE *</Text>
              <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.textSecondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={customPassword}
                  onChangeText={setCustomPassword}
                  placeholder={accountMode === 'register' ? 'Mínimo de 8 caracteres' : 'Introduza a sua palavra-passe'}
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>USUÁRIO</Text>
              <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <Ionicons name="person-outline" size={18} color={theme.textSecondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Digite seu usuário"
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="none"
                />
              </View>

              <Text style={[styles.label, { color: theme.textSecondary, marginTop: 14 }]}>SENHA</Text>
              <View style={[styles.inputBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.textSecondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••"
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {error ? <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.loginButton, { backgroundColor: theme.primary }]}
            onPress={handleLogin}
            activeOpacity={0.85}
          >
            <Text style={[styles.loginButtonText, { color: theme.primaryText }]}>
              {submitting ? 'Aguarde…' : loginMode === 'custom' ? (accountMode === 'register' ? 'Criar conta do mercado' : 'Entrar no mercado') : 'Entrar (Demo)'}
            </Text>
            {submitting && <ActivityIndicator color={theme.primaryText} style={{ marginLeft: 8 }} />}
          </TouchableOpacity>

          {loginMode === 'demo' && (
            <Text style={[styles.demoHint, { color: theme.textSecondary }]}> 
              Demo padrão: gerente / 1234 (Mercado São Jorge)
            </Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topThemeBar: {
    width: '100%',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
  },
  themeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    padding: 26,
    borderRadius: 18,
    borderWidth: 1,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },
  tabRow: {
    flexDirection: 'row',
    width: '100%',
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 7,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
  },
  errorText: {
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  loginButton: {
    width: '100%',
    height: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  loginButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  demoHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
});

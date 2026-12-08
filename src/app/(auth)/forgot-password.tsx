import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthScreen, AuthFooterLink } from '@/components/auth/AuthScreen';
import { AuthInput } from '@/components/auth/AuthInput';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { useAuthTheme, type AuthTheme } from '@/constants/authTheme';
import { forgotPassword } from '@/services/api/authService';
import { ApiError } from '@/services/api/interceptors';
import {
  hasErrors,
  validateForgotPasswordForm,
  type AuthFormErrors,
} from '@/utils/validation';
import { useT } from '@/providers/I18nProvider';

export default function ForgotPasswordScreen() {
  const t = useT();
  const router = useRouter();
  const theme = useAuthTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [loading, setLoading] = useState(false);

  const goToLogin = () => {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/(auth)/login');
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    goToLogin();
  };

  const handleSendCode = async () => {
    const validationErrors = validateForgotPasswordForm({ email });
    setErrors(validationErrors);

    if (hasErrors(validationErrors)) return;

    setLoading(true);
    try {
      await forgotPassword(email.trim().toLowerCase());
      Alert.alert(
        'E-mail enviado',
        'Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.',
        [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }],
      );
    } catch (error) {
      if (error instanceof ApiError) {
        Alert.alert('Erro', error.message);
      } else {
        Alert.alert('Erro', 'Não foi possível enviar o e-mail. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title={t("Esqueceu a senha?")}
      subtitle={t("Digite o e-mail associado à sua conta e enviaremos um código de verificação para redefinir sua senha.")}
      onBack={handleBack}
      footer={
        <AuthFooterLink
          text="Lembrou a senha?"
          linkText="Fazer Login"
          onPress={goToLogin}
        />
      }
    >
      <View style={styles.form}>
        <AuthInput
          label={t("Endereço de e-mail")}
          placeholder={t("seuemail@exemplo.com")}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setErrors((prev) => {
              if (!prev.email) return prev;
              const next = { ...prev };
              delete next.email;
              return next;
            });
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="done"
          onSubmitEditing={handleSendCode}
        />

        <AuthSubmitButton label={t("Enviar código")} onPress={handleSendCode} loading={loading} />
      </View>
    </AuthScreen>
  );
}

const createStyles = (theme: AuthTheme) =>
  StyleSheet.create({
    form: {
      marginTop: 28,
    },
  });

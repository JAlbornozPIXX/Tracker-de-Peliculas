import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthButton } from '@/modules/auth/components/auth-button';
import { AuthTextField } from '@/modules/auth/components/auth-text-field';
import { validateEmail } from '@/modules/auth/utils/validators';
import { FontSize, Spacing, themedStyles } from '@/theme';
import { announce } from '@/utils/accessibility';
import { supabase } from '@/utils/supabase';

export default function ForgotPassword() {
  const router = useRouter();
  const styles = useStyles();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    const emailError = validateEmail(email);
    setError(emailError);
    if (emailError) {
      announce(emailError);
      return;
    }

    setIsSubmitting(true);
    const redirectTo = Linking.createURL('reset-password');
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

    setIsSubmitting(false);

    if (resetError) {
      setError(resetError.message);
      announce(resetError.message);
      return;
    }

    router.push('/check-email');
  }

  function handleGoToSignIn() {
    router.back();
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>¿Olvidaste tu contraseña?</Text>
            <Text style={styles.subtitle}>
              Ingresa tu correo y te enviaremos instrucciones para recuperarla.
            </Text>
          </View>

          <View style={styles.form}>
            <AuthTextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="tucorreo@ejemplo.com"
              error={error}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
            />

            <AuthButton
              label="Enviar instrucciones"
              onPress={handleSubmit}
              disabled={isSubmitting}
            />
          </View>

          <View style={styles.footer}>
            <AuthButton label="Volver a iniciar sesión" onPress={handleGoToSignIn} variant="link" />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: FontSize.xxl,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: FontSize.md,
  },
  form: {
    gap: Spacing.md,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: Spacing.xl,
  },
}));

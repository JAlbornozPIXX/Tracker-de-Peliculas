import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useId, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chips, type ChipOption } from '@/components/chips';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { getProfile, updateDisplayName, uploadAvatar } from '@/modules/profile/api/profile';
import { ProfileAvatar } from '@/modules/profile/components/profile-avatar';
import { themedStyles, useAppTheme, type ColorScheme } from '@/theme';
import { announce, inputLabel } from '@/utils/accessibility';
import { errorMessage, showAlert } from '@/utils/alert';

const THEME_OPTIONS: ChipOption<ColorScheme>[] = [
  { key: 'dark', label: 'Oscuro', accessibilityLabel: 'Tema oscuro' },
  { key: 'light', label: 'Claro', accessibilityLabel: 'Tema claro' },
];

export default function Profile() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const { scheme, colors, setScheme } = useAppTheme();
  const styles = useStyles();
  const nameLabelId = useId();

  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const userId = session?.user.id;
  const email = session?.user.email ?? 'Sin correo';

  useEffect(() => {
    if (!userId) return;
    async function loadProfile() {
      try {
        const profile = await getProfile(userId!);
        setDisplayName(profile?.displayName ?? '');
        setSavedName(profile?.displayName ?? '');
        setAvatarUrl(profile?.avatarUrl ?? null);
      } catch (err) {
        showAlert('No se pudo cargar tu perfil', errorMessage(err));
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [userId]);

  const trimmedName = displayName.trim();
  const canSave = !savingName && trimmedName.length > 0 && trimmedName !== savedName;

  const handleSaveName = useCallback(async () => {
    if (!canSave || !userId) return;
    setSavingName(true);
    try {
      await updateDisplayName(userId, trimmedName);
      setSavedName(trimmedName);
      announce('Nombre guardado');
    } catch (err) {
      showAlert('No se pudo guardar tu nombre', errorMessage(err));
    } finally {
      setSavingName(false);
    }
  }, [canSave, trimmedName, userId]);

  const handlePickAvatar = useCallback(async () => {
    if (!userId) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert('Permiso necesario', 'Activa el acceso a tus fotos para cambiar tu avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });

    if (result.canceled) return;

    setUploadingAvatar(true);
    try {
      const newUrl = await uploadAvatar(userId, result.assets[0]);
      setAvatarUrl(`${newUrl}?t=${Date.now()}`);
      announce('Foto de perfil actualizada');
    } catch (err) {
      showAlert('No se pudo subir tu foto', errorMessage(err));
    } finally {
      setUploadingAvatar(false);
    }
  }, [userId]);

  async function handleSignOut() {
    await signOut();
  }

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator accessibilityLabel="Cargando tu perfil" color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={6}
          onPress={() => router.back()}
          style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          Perfil
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.avatarSection}>
          <ProfileAvatar
            avatarUrl={avatarUrl}
            label={savedName || email}
            size={96}
            loading={uploadingAvatar}
            onPress={handlePickAvatar}
          />
          <Text style={styles.avatarHint}>Toca la foto para cambiarla</Text>
        </View>

        <View style={styles.field}>
          <Text nativeID={nameLabelId} style={styles.label}>
            Nombre
          </Text>
          <TextInput
            {...inputLabel('Nombre', { value: displayName, labelId: nameLabelId })}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="¿Cómo quieres que te llamemos?"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            returnKeyType="done"
            onSubmitEditing={handleSaveName}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: savingName }}
            disabled={!canSave}
            onPress={handleSaveName}
            style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}>
            {savingName ? (
              <ActivityIndicator accessibilityLabel="Guardando" color={colors.onAccent} size="small" />
            ) : (
              <Text style={styles.saveButtonText}>Guardar</Text>
            )}
          </Pressable>
        </View>

        <View accessible screenReaderFocusable accessibilityLabel={`Correo: ${email}`} style={styles.field}>
          <Text style={styles.label}>Correo</Text>
          <Text style={styles.readOnlyValue}>{email}</Text>
        </View>

        <View style={styles.field}>
          <Text accessibilityRole="header" style={styles.label}>
            Apariencia
          </Text>
          <Chips options={THEME_OPTIONS} value={scheme} onChange={setScheme} />
        </View>

        <Pressable accessibilityRole="button" onPress={handleSignOut} style={styles.signOutButton}>
          <Text style={styles.signOutText}>Cerrar sesión</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  loadingScreen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  backButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: colors.text, fontSize: 22, lineHeight: 22 },
  headerSpacer: { width: 38, height: 38 },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, gap: 22 },
  avatarSection: { alignItems: 'center', gap: 10, marginTop: 8 },
  avatarHint: { color: colors.textMuted, fontSize: 12 },
  field: { gap: 8 },
  label: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  input: { backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 15 },
  readOnlyValue: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: colors.textMuted, fontSize: 15 },
  saveButton: { alignSelf: 'flex-start', backgroundColor: colors.accentFill, borderRadius: 14, paddingVertical: 11, paddingHorizontal: 18 },
  saveButtonDisabled: { backgroundColor: colors.accentFillDisabled, opacity: 0.6 },
  saveButtonText: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
  signOutButton: { marginTop: 10, alignItems: 'center', borderRadius: 14, paddingVertical: 14, borderWidth: 1, borderColor: colors.danger },
  signOutText: { color: colors.danger, fontSize: 14, fontWeight: '700' },
}));

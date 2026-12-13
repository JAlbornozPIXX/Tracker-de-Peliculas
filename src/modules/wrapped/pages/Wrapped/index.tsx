import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View, type ViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { formatMinutes } from '@/modules/stats/utils/format';
import { getWrapped } from '@/modules/wrapped/api/wrapped';
import { WrappedCard } from '@/modules/wrapped/components/wrapped-card';
import { shareViewAsImage } from '@/modules/wrapped/utils/share-image';
import { isWrappedReady, WRAPPED_MIN_VIEWS, type WrappedSummary } from '@/modules/wrapped/utils/summary';
import { themedStyles, useThemeColors } from '@/theme';
import { errorMessage, showAlert } from '@/utils/alert';

function PartialSummary({ summary, onSearch }: { summary: WrappedSummary; onSearch: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.panelTitle}>
        Registra más películas para tu Wrapped
      </Text>
      <Text style={styles.panelCopy}>
        Llevas {summary.views === 1 ? '1 vista' : `${summary.views} vistas`} en {summary.year}. Con {WRAPPED_MIN_VIEWS} se
        arma tu tarjeta del año.
      </Text>
      <View style={styles.partialTotals}>
        <Text style={styles.partialValue}>{summary.titles === 1 ? '1 título' : `${summary.titles} títulos`}</Text>
        <Text style={styles.partialValue}>{formatMinutes(summary.minutes)}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onSearch} style={styles.primaryButton}>
        <Text style={styles.primaryButtonText}>Buscar películas</Text>
      </Pressable>
    </View>
  );
}

export default function Wrapped() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useThemeColors();
  const { session } = useAuth();
  const userId = session?.user.id;
  const year = new Date().getFullYear();
  const cardRef = useRef<ViewInstance>(null);
  const [summary, setSummary] = useState<WrappedSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const loadSummary = useCallback(() => {
    if (!userId) return;
    let active = true;
    setLoadError(null);
    getWrapped(userId, year)
      .then((data) => active && setSummary(data))
      .catch((err) => active && setLoadError(errorMessage(err) || 'Inténtalo de nuevo.'));
    return () => {
      active = false;
    };
  }, [userId, year]);

  useFocusEffect(loadSummary);

  async function handleShare() {
    setSharing(true);
    try {
      const shared = await shareViewAsImage(cardRef, `wrapped-${year}`);
      if (!shared) showAlert('No se puede compartir', 'Este dispositivo no permite compartir imágenes.');
    } catch (err) {
      showAlert('No se pudo crear la imagen', errorMessage(err));
    } finally {
      setSharing(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver al inicio"
          hitSlop={6}
          onPress={() => router.dismissTo('/explore')}
          style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          Wrapped {year}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}>
        {loadError ? (
          <View accessibilityLiveRegion="polite" style={styles.panel}>
            <Text accessibilityRole="header" style={styles.panelTitle}>
              No se pudo cargar tu Wrapped
            </Text>
            <Text style={styles.panelCopy}>{loadError}</Text>
            <Pressable accessibilityRole="button" onPress={() => loadSummary()} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : !summary ? (
          <ActivityIndicator
            accessibilityLabel="Cargando tu Wrapped"
            color={colors.accent}
            size="large"
            style={styles.loading}
          />
        ) : isWrappedReady(summary) ? (
          <>
            <WrappedCard ref={cardRef} summary={summary} />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: sharing }}
              disabled={sharing}
              onPress={handleShare}
              style={[styles.primaryButton, styles.shareButton, sharing && styles.buttonDisabled]}>
              {sharing ? (
                <ActivityIndicator accessibilityLabel="Creando la imagen" color={colors.onAccent} />
              ) : (
                <Text style={styles.primaryButtonText}>{Platform.OS === 'web' ? 'Descargar imagen' : 'Compartir'}</Text>
              )}
            </Pressable>
          </>
        ) : (
          <PartialSummary summary={summary} onSearch={() => router.push('/search')} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  backButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: colors.text, fontSize: 22, lineHeight: 22 },
  title: { color: colors.text, fontSize: 21, fontWeight: '800' },
  content: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 6 },
  loading: { marginTop: 80 },
  panel: { alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: 15, borderWidth: 1, borderColor: colors.borderSubtle, padding: 18 },
  panelTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  panelCopy: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  partialTotals: { flexDirection: 'row', gap: 16, marginTop: 14 },
  partialValue: { color: colors.accentText, fontSize: 15, fontWeight: '700' },
  primaryButton: { alignSelf: 'flex-start', marginTop: 16, minWidth: 140, alignItems: 'center', backgroundColor: colors.accentFill, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 18 },
  primaryButtonText: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
  shareButton: { alignSelf: 'center', marginTop: 20 },
  buttonDisabled: { opacity: 0.6 },
}));

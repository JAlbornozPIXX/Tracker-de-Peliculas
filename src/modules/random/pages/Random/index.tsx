import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChipOption, Chips } from '@/components/chips';
import { HomeBackButton } from '@/components/home-back-button';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { getMovieGenres, type Genre } from '@/modules/movies/api/tmdb';
import { RouletteMode } from '@/modules/random/components/roulette-mode';
import { SimpleDrawMode } from '@/modules/random/components/simple-draw-mode';
import { themedStyles } from '@/theme';
import { errorMessage, showAlert } from '@/utils/alert';

type Mode = 'simple' | 'roulette';

const MODE_OPTIONS: ChipOption<Mode>[] = [
  { key: 'simple', label: 'Sorteo simple' },
  { key: 'roulette', label: 'Ruleta' },
];

export default function Random() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session?.user.id;
  const styles = useStyles();

  const [mode, setMode] = useState<Mode>('roulette');
  // Géneros de TheMovieDB, de donde salen ruleta y sorteo; null mientras cargan.
  const [genres, setGenres] = useState<Genre[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getMovieGenres(controller.signal)
      .then((tmdbGenres) => setGenres([...tmdbGenres].sort((a, b) => a.name.localeCompare(b.name, 'es'))))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setGenres([]);
        showAlert('No se pudieron cargar los géneros', errorMessage(err));
      });
    return () => controller.abort();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <HomeBackButton />
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={styles.title}>
            {mode === 'roulette' ? 'Ruleta' : 'Sorteo simple'}
          </Text>
          <Text style={styles.subtitle}>Una película al azar</Text>
        </View>
      </View>
      <View style={styles.modeRow}>
        <Chips options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        {/* Los dos modos quedan montados para no perder su sorteo al cambiar. */}
        {userId && (
          <>
            <View style={mode !== 'simple' && styles.hidden}>
              <SimpleDrawMode userId={userId} genres={genres} />
            </View>
            <View style={mode !== 'roulette' && styles.hidden}>
              <RouletteMode userId={userId} genres={genres ?? []} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 21, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  modeRow: { paddingHorizontal: 16, paddingBottom: 16 },
  content: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 4 },
  hidden: { display: 'none' },
}));

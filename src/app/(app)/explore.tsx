import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOTTOM_BAR_SPACE, BottomBar } from '@/components/bottom-bar';
import { GoldenPoster } from '@/components/golden-poster';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { ListsSection } from '@/modules/lists/components/lists-section';
import { getCatalogMovies } from '@/modules/movies/api/movies';
import type { TrackedMovie } from '@/modules/movies/api/user-movies';
import { useUserMovies } from '@/modules/movies/hooks/use-user-movies';
import { getProfile } from '@/modules/profile/api/profile';
import { ProfileAvatar } from '@/modules/profile/components/profile-avatar';
import { formatRating } from '@/modules/stats/utils/format';
import { getShamePile } from '@/modules/watchlist/api/shame';
import { SHAME_MIN_DAYS } from '@/modules/watchlist/utils/shame';
import { themedStyles, useThemeColors } from '@/theme';
import { errorMessage, showAlert } from '@/utils/alert';

type Movie = {
  id: number;
  title: string;
  overview: string | null;
  poster_url: string | null;
};

const CARD_WIDTH = 142;
const COMPACT_CARD_WIDTH = 128;

function MovieCard({
  movie,
  rating,
  compact = false,
  onPress,
}: {
  movie: Movie;
  rating: number | null;
  compact?: boolean;
  onPress?: () => void;
}) {
  const styles = useStyles();
  const width = compact ? COMPACT_CARD_WIDTH : CARD_WIDTH;
  const stars = rating != null ? `, calificada con ${formatRating(rating)} estrellas` : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${movie.title}, película${stars}`}
      onPress={onPress}
      style={{ width }}>
      <GoldenPoster posterUrl={movie.poster_url} title={movie.title} rating={rating} size={width} decorative />
      <Text numberOfLines={2} style={styles.movieTitle}>
        {movie.title}
      </Text>
      <Text style={styles.movieMeta}>Película</Text>
    </Pressable>
  );
}

function SearchBar({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Buscar películas y series"
      onPress={onPress}
      style={styles.searchBar}>
      <Text style={styles.searchBarIcon}>⌕</Text>
      <Text style={styles.searchBarPlaceholder}>Buscar películas y series</Text>
    </Pressable>
  );
}

// Zonas que no están en la barra inferior: van justo bajo la búsqueda para que
// se vean al abrir la app, sin tener que bajar.
const QUICK_ACCESS = [
  { href: '/random', icon: '◎', label: 'Ruleta' },
  { href: '/shame', icon: '⏳', label: 'Vergüenza' },
  { href: '/ranking', icon: '★', label: 'Ranking' },
  { href: '/stats', icon: '▤', label: 'Estadísticas' },
  { href: '/challenges', icon: '⚑', label: 'Retos' },
  { href: '/wrapped', icon: '✦', label: 'Wrapped' },
] as const;

function QuickAccess({ onOpen }: { onOpen: (href: (typeof QUICK_ACCESS)[number]['href']) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.quickGrid}>
      {QUICK_ACCESS.map((item) => (
        <Pressable
          key={item.href}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={() => onOpen(item.href)}
          style={({ pressed }) => [styles.quickTile, pressed && styles.quickTilePressed]}>
          <Text style={styles.quickIcon}>{item.icon}</Text>
          <Text numberOfLines={1} style={styles.quickLabel}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function ShameBanner({ count, onPress }: { count: number; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${count === 1 ? '1 película' : `${count} películas`} en la pila de la vergüenza`}
      accessibilityHint="Abre el repaso de las que llevan tiempo pendientes"
      onPress={onPress}
      style={styles.shameBanner}>
      <Text style={styles.shameIcon}>⏳</Text>
      <View style={styles.shameText}>
        <Text style={styles.shameTitle}>
          {count === 1 ? '1 película' : `${count} películas`} en la pila de la vergüenza
        </Text>
        <Text style={styles.shameCopy}>Llevan {SHAME_MIN_DAYS} días o más en Ver más tarde.</Text>
      </View>
      <Text style={styles.shameArrow}>›</Text>
    </Pressable>
  );
}

// Decidir rápido (N-03): con pendientes, la Ruleta se ofrece justo después.
function RouletteCard({ pending, onPress }: { pending: number; onPress: () => void }) {
  const styles = useStyles();
  const copy =
    pending > 0
      ? `Tienes ${pending === 1 ? '1 título' : `${pending} títulos`} para ver. Gira la Ruleta y decide en segundos.`
      : 'Gira la Ruleta y deja que el azar elija por ti.';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir la Ruleta para elegir qué ver"
      accessibilityHint={copy}
      onPress={onPress}
      style={({ pressed }) => [styles.rouletteCard, pressed && styles.rouletteCardPressed]}>
      <View style={styles.rouletteIconWrap}>
        <Text style={styles.rouletteIcon}>◎</Text>
      </View>
      <View style={styles.rouletteText}>
        <Text style={styles.rouletteTitle}>¿No sabes qué ver?</Text>
        <Text style={styles.rouletteCopy}>{copy}</Text>
      </View>
      <Text style={styles.rouletteArrow}>›</Text>
    </Pressable>
  );
}

// Primer nombre para el saludo: el nombre del perfil o, si no hay, el correo.
function firstName(label: string): string {
  const base = label.includes('@') ? label.split('@')[0] : label;
  const first = base.trim().split(/[\s._-]+/)[0] ?? '';
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : '';
}

// Usuario nuevo, sin títulos: en vez de secciones vacías, un solo llamado a buscar (AC-38).
function WelcomePanel({ onSearch }: { onSearch: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.welcome}>
      <Text accessibilityRole="header" style={styles.welcomeTitle}>
        Busca tu primera película
      </Text>
      <Text style={styles.emptyCopy}>
        Encuéntrala en TheMovieDB, márcala como Viendo o Ver más tarde y aparecerá aquí.
      </Text>
      <Pressable accessibilityRole="button" onPress={onSearch} style={styles.welcomeButton}>
        <Text style={styles.welcomeButtonText}>Buscar películas</Text>
      </Pressable>
    </View>
  );
}

function SectionTitle({ title, count }: { title: string; count?: number }) {
  const styles = useStyles();
  return (
    <View style={styles.sectionTitleRow}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {count !== undefined && <Text style={styles.sectionCount}>{count} títulos</Text>}
    </View>
  );
}

function TrackedSection({
  title,
  items,
  ratings,
  emptyTitle,
  emptyCopy,
  onOpen,
}: {
  title: string;
  items: TrackedMovie[];
  ratings: Record<number, number | null>;
  emptyTitle: string;
  emptyCopy: string;
  onOpen: (movieId: number) => void;
}) {
  const styles = useStyles();
  return (
    <View accessibilityLabel={`${title}, ${items.length === 1 ? '1 título' : `${items.length} títulos`}`}>
      <SectionTitle title={title} count={items.length} />
      {items.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {items.map(
            (item) =>
              item.movie && (
                <MovieCard
                  key={item.movieId}
                  movie={item.movie}
                  rating={ratings[item.movieId] ?? null}
                  onPress={() => onOpen(item.movieId)}
                />
              )
          )}
        </ScrollView>
      ) : (
        <View style={styles.emptyPanel}>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyCopy}>{emptyCopy}</Text>
        </View>
      )}
    </View>
  );
}

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useThemeColors();
  // La sesión guardada: no depende de la red, así Inicio carga lo que pueda sin conexión.
  const { session } = useAuth();
  const userId = session?.user.id;
  const email = session?.user.email;
  const [movies, setMovies] = useState<Movie[]>([]);
  // Las secciones por estado salen del mismo seguimiento, con RLS (L1).
  const userMovies = useUserMovies(userId);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarLabel, setAvatarLabel] = useState('');
  const [shameCount, setShameCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Se recarga al volver a la pantalla para reflejar los estados cambiados
  // desde el detalle de una película y la foto cambiada desde el perfil.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadHome() {
        if (userId) {
          let catalogError: unknown = null;
          const [catalog, profile, shame] = await Promise.all([
            // El catálogo propio (RN-03): la tabla movies tiene también las
            // películas de otros usuarios.
            getCatalogMovies(userId).catch((err: unknown) => {
              catalogError = err;
              return null;
            }),
            // Sin perfil se muestra la inicial del correo.
            getProfile(userId).catch(() => null),
            // El aviso es secundario: si falla, Inicio se muestra igual.
            getShamePile(userId).catch(() => []),
          ]);
          if (!active) return;

          if (catalog) setMovies(catalog);
          else showAlert('No se pudo cargar el catálogo', errorMessage(catalogError));
          setShameCount(shame.length);

          // La foto se sube siempre a la misma URL; updated_at cambia con cada
          // subida y evita que se muestre la imagen anterior desde la caché.
          setAvatarUrl(
            profile?.avatarUrl ? `${profile.avatarUrl}?t=${encodeURIComponent(profile.updatedAt ?? '')}` : null
          );
          setAvatarLabel(profile?.displayName || email || '');
        }

        setLoading(false);
      }

      loadHome();
      return () => {
        active = false;
      };
    }, [userId, email])
  );

  const watching = userMovies.byStatus('watching');
  const toWatch = userMovies.byStatus('watchlist');
  const name = firstName(avatarLabel);
  const isNewUser = !userMovies.failed && userMovies.tracked.length === 0 && movies.length === 0;
  const openMovie = (movieId: number) =>
    router.push({ pathname: '/movie/[id]', params: { id: String(movieId) } });

  if (loading || (userId != null && !userMovies.loaded)) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator accessibilityLabel="Cargando" color={colors.accent} size="large" />
        <Text style={styles.loadingText}>Preparando tu cartelera</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + BOTTOM_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.eyebrow}>CINE-TECA</Text>
            <Text accessibilityRole="header" style={styles.greeting}>
              {name ? `Hola, ${name}` : 'Tu espacio de cine'}
            </Text>
            <Text style={styles.subGreeting}>¿Qué vemos hoy?</Text>
          </View>
          <ProfileAvatar
            avatarUrl={avatarUrl}
            label={avatarLabel}
            size={42}
            accessibilityLabel="Ver perfil"
            onPress={() => router.push('/profile')}
          />
        </View>

        <SearchBar onPress={() => router.push('/search')} />

        <QuickAccess onOpen={(href) => router.push(href)} />

        {shameCount > 0 && <ShameBanner count={shameCount} onPress={() => router.push('/shame')} />}

        {isNewUser ? (
          <WelcomePanel onSearch={() => router.push('/search')} />
        ) : (
          <>
            <TrackedSection
              title="Continuar viendo"
              items={watching}
              ratings={userMovies.ratings}
              emptyTitle="Tu próxima sesión empieza aquí"
              emptyCopy="Marca una película como “Viendo” para encontrarla rápidamente."
              onOpen={openMovie}
            />
            <TrackedSection
              title="Para ver"
              items={toWatch}
              ratings={userMovies.ratings}
              emptyTitle="Nada pendiente por ahora"
              emptyCopy="Lo que marques como “Ver más tarde” queda aquí."
              onOpen={openMovie}
            />
            <RouletteCard pending={toWatch.length} onPress={() => router.push('/random')} />
          </>
        )}

        <ListsSection />

        {!isNewUser && <SectionTitle title="Catálogo" count={movies.length} />}
        {isNewUser ? null : movies.length > 0 ? (
          // FlatList: el catálogo completo puede tener cientos de títulos y
          // solo se dibujan los que están cerca de la pantalla.
          <FlatList
            horizontal
            data={movies}
            keyExtractor={(movie) => String(movie.id)}
            renderItem={({ item: movie }) => (
              <MovieCard
                movie={movie}
                rating={userMovies.ratings[movie.id] ?? null}
                compact
                onPress={() => openMovie(movie.id)}
              />
            )}
            initialNumToRender={6}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
          />
        ) : (
          <View style={styles.emptyPanel}>
            <Text style={styles.emptyTitle}>Todavía no hay películas</Text>
            <Text style={styles.emptyCopy}>Busca títulos en Descubre y agrégalos a una lista o márcalos para llenar tu cartelera.</Text>
          </View>
        )}
      </ScrollView>

      <BottomBar active="home" />
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  loadingScreen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', gap: 14 },
  loadingText: { color: colors.textSecondary, fontSize: 14 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 120 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  eyebrow: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  greeting: { color: colors.text, fontSize: 23, fontWeight: '700', marginTop: 4 },
  subGreeting: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 22 },
  quickTile: { flexBasis: '30%', flexGrow: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border },
  quickTilePressed: { backgroundColor: colors.inputPressed },
  quickIcon: { color: colors.accentText, fontSize: 18, lineHeight: 20 },
  quickLabel: { color: colors.textSoft, fontSize: 12, fontWeight: '700' },
  shameBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder, marginBottom: 22 },
  shameIcon: { fontSize: 22 },
  shameText: { flex: 1 },
  shameTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  shameCopy: { color: colors.warningText, fontSize: 12, marginTop: 3 },
  shameArrow: { color: colors.gold, fontSize: 24, lineHeight: 24 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, marginBottom: 22 },
  searchBarIcon: { color: colors.accentText, fontSize: 18 },
  searchBarPlaceholder: { color: colors.placeholder, fontSize: 14 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 },
  sectionTitle: { color: colors.text, fontSize: 21, fontWeight: '800' },
  sectionCount: { color: colors.textMuted, fontSize: 12 },
  row: { gap: 12, paddingBottom: 28 },
  movieTitle: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '700', marginTop: 9 },
  movieMeta: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  emptyPanel: { backgroundColor: colors.surface, borderRadius: 15, borderWidth: 1, borderColor: colors.borderSubtle, padding: 18, marginBottom: 24 },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  emptyCopy: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  welcome: { borderRadius: 18, padding: 20, backgroundColor: colors.highlight, borderWidth: 1, borderColor: colors.highlightBorder, marginBottom: 24 },
  welcomeTitle: { color: colors.highlightTitle, fontSize: 20, fontWeight: '800' },
  welcomeButton: { alignSelf: 'flex-start', marginTop: 16, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.accentFill },
  welcomeButtonText: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
  rouletteCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, backgroundColor: colors.highlight, borderWidth: 1, borderColor: colors.highlightBorder, marginTop: -6, marginBottom: 26 },
  rouletteCardPressed: { backgroundColor: colors.highlightPressed },
  rouletteIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accentFill, alignItems: 'center', justifyContent: 'center' },
  rouletteIcon: { color: colors.onAccent, fontSize: 22, lineHeight: 24 },
  rouletteText: { flex: 1 },
  rouletteTitle: { color: colors.highlightTitle, fontSize: 16, fontWeight: '800' },
  rouletteCopy: { color: colors.highlightCopy, fontSize: 12, lineHeight: 17, marginTop: 3 },
  rouletteArrow: { color: colors.accentText, fontSize: 26, lineHeight: 26 },
}));

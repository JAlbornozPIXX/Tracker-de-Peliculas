import { useRouter } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOTTOM_BAR_SPACE, BottomBar } from '@/components/bottom-bar';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { MovieResultCard } from '@/modules/movies/components/movie-result-card';
import {
  Genre,
  MovieResult,
  TmdbError,
  discoverMoviesByGenres,
  getMovieGenres,
  searchMovies,
} from '@/modules/movies/api/tmdb';
import { themedStyles, useThemeColors } from '@/theme';
import { announce, inputLabel } from '@/utils/accessibility';

const SEARCH_DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 2;

// Lo que TalkBack dice al llegar la primera página de una búsqueda.
function resultsAnnouncement(count: number, totalPages: number): string {
  if (count === 0) return 'Sin resultados';
  if (totalPages > 1) return `Más de ${count} resultados`;
  return count === 1 ? '1 resultado' : `${count} resultados`;
}

export default function Search() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useThemeColors();
  const inputRef = useRef<TextInputInstance>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MovieResult[]>([]);
  const [loading, setLoading] = useState(false);
  // canRetry: «Reintentar» no sirve si el problema no es pasajero (p. ej. sesión vencida).
  const [error, setError] = useState<{ message: string; canRetry: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreController = useRef<AbortController | null>(null);

  const trimmedQuery = query.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    const focusTimeout = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(focusTimeout);
  }, []);

  // Sin categorías la búsqueda por texto sigue funcionando, así que un fallo
  // aquí no se muestra como error.
  useEffect(() => {
    const controller = new AbortController();
    getMovieGenres(controller.signal)
      .then(setGenres)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Con texto se busca por nombre (filtrando por las categorías elegidas, si
  // hay); solo con categorías se muestran sus películas más populares.
  const fetchPage = useCallback(
    (pageNumber: number, signal: AbortSignal) =>
      debouncedQuery.length >= MIN_QUERY_LENGTH
        ? searchMovies(debouncedQuery, signal, selectedGenreIds, pageNumber)
        : discoverMoviesByGenres(selectedGenreIds, signal, pageNumber),
    [debouncedQuery, selectedGenreIds]
  );

  // Una búsqueda nueva (otro texto u otras categorías) empieza de cero. Se
  // ajusta durante el render y no en el efecto, así no se pinta un instante
  // con los resultados de la búsqueda anterior.
  const hasActiveSearch = debouncedQuery.length >= MIN_QUERY_LENGTH || selectedGenreIds.length > 0;
  const searchKey = `${debouncedQuery}|${selectedGenreIds.join(',')}`;
  const [currentSearch, setCurrentSearch] = useState(searchKey);
  if (searchKey !== currentSearch) {
    setCurrentSearch(searchKey);
    setResults([]);
    setPage(1);
    setTotalPages(0);
    setLoadingMore(false);
    setError(null);
    setLoading(hasActiveSearch);
  }

  // Una búsqueda nueva descarta cualquier página siguiente en camino. Va en un
  // efecto de layout, que corre junto con el render: así esa página no
  // alcanza a agregarse a los resultados de la búsqueda nueva.
  useLayoutEffect(() => {
    loadMoreController.current?.abort();
  }, [searchKey]);

  // attempt cambia con «Reintentar»: vuelve a pedir la primera página.
  useEffect(() => {
    if (debouncedQuery.length < MIN_QUERY_LENGTH && selectedGenreIds.length === 0) return;

    const controller = new AbortController();
    fetchPage(1, controller.signal)
      .then((firstPage) => {
        if (controller.signal.aborted) return;
        setResults(firstPage.results);
        setTotalPages(firstPage.totalPages);
        announce(resultsAnnouncement(firstPage.results.length, firstPage.totalPages));
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        setResults([]);
        // TheMovieDB caído no es lo mismo que «Sin resultados» (AC-36).
        const failure =
          err instanceof TmdbError
            ? { message: err.message, canRetry: err.canRetry }
            : { message: 'No se pudo completar la búsqueda. Intenta nuevamente.', canRetry: true };
        setError(failure);
        announce(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [debouncedQuery, selectedGenreIds, fetchPage, attempt]);

  function handleRetry() {
    setError(null);
    setLoading(true);
    setAttempt((current) => current + 1);
  }

  // Al llegar al final de la lista se pide la página siguiente y se agrega
  // debajo de lo que ya está en pantalla.
  function handleLoadMore() {
    if (loading || loadingMore || results.length === 0 || page >= totalPages) return;

    const controller = new AbortController();
    loadMoreController.current = controller;
    const nextPage = page + 1;
    setLoadingMore(true);

    fetchPage(nextPage, controller.signal)
      .then((next) => {
        if (controller.signal.aborted) return;
        setPage(nextPage);
        setResults((current) => {
          const seen = new Set(current.map((item) => `${item.mediaType}-${item.id}`));
          return [...current, ...next.results.filter((item) => !seen.has(`${item.mediaType}-${item.id}`))];
        });
      })
      // Si falla, se conserva lo ya cargado y se puede reintentar deslizando.
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMore(false);
      });
  }

  const handleClear = useCallback(() => {
    setQuery('');
    setResults([]);
    setError(null);
    inputRef.current?.focus();
  }, []);

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    router.back();
  }, [router]);

  const hasDebouncedQuery = debouncedQuery.length >= MIN_QUERY_LENGTH;
  const hasGenres = selectedGenreIds.length > 0;
  const showHint = !hasGenres && trimmedQuery.length > 0 && trimmedQuery.length < MIN_QUERY_LENGTH;
  const showEmptyState =
    !loading && !error && !showHint && (hasDebouncedQuery || hasGenres) && results.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={6}
          onPress={handleClose}
          style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>

        <View style={styles.searchBox}>
          <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.searchIcon}>
            ⌕
          </Text>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar películas y series"
            placeholderTextColor={colors.placeholder}
            style={styles.searchInput}
            autoCorrect={false}
            returnKeyType="search"
            {...inputLabel('Buscar películas y series', { value: query })}
          />
          {query.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={12} onPress={handleClear}>
              <Text style={styles.clearIcon}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      {genres.length > 0 && (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.genreRow}>
            {genres.map((genre) => {
              const active = selectedGenreIds.includes(genre.id);
              return (
                <Pressable
                  key={genre.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Categoría ${genre.name}`}
                  hitSlop={4}
                  onPress={() =>
                    setSelectedGenreIds((current) =>
                      active ? current.filter((id) => id !== genre.id) : [...current, genre.id]
                    )
                  }
                  style={[styles.genreChip, active && styles.genreChipActive]}>
                  <Text style={[styles.genreChipText, active && styles.genreChipTextActive]}>{genre.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item) => `${item.mediaType}-${item.id}`}
        renderItem={({ item }) => (
          <MovieResultCard
            movie={item}
            onPress={() =>
              router.push({
                pathname: '/movie/[id]',
                params: { id: String(item.id), mediaType: item.mediaType },
              })
            }
          />
        )}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + BOTTOM_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              accessibilityLabel="Cargando más resultados"
              color={colors.accent}
              style={styles.footerSpinner}
            />
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              accessibilityLabel="Buscando"
              color={colors.accent}
              size="large"
              style={styles.stateSpacing}
            />
          ) : error ? (
            <View style={styles.stateSpacing}>
              <Text style={[styles.stateText, styles.errorText]}>{error.message}</Text>
              {error.canRetry && (
                <Pressable accessibilityRole="button" onPress={handleRetry} style={styles.retryButton}>
                  <Text style={styles.retryText}>Reintentar</Text>
                </Pressable>
              )}
            </View>
          ) : showEmptyState ? (
            <Text style={[styles.stateText, styles.stateSpacing]}>
              {hasDebouncedQuery
                ? `No encontramos resultados para “${debouncedQuery}”${hasGenres ? (selectedGenreIds.length === 1 ? ' en esta categoría' : ' en estas categorías') : ''}.`
                : selectedGenreIds.length === 1
                  ? 'No encontramos títulos en esta categoría.'
                  : 'No encontramos títulos que estén en todas estas categorías.'}
            </Text>
          ) : showHint ? (
            <Text style={[styles.stateText, styles.stateSpacing]}>
              Escribe al menos {MIN_QUERY_LENGTH} letras para buscar.
            </Text>
          ) : (
            <Text style={[styles.stateText, styles.stateSpacing]}>
              Busca tus películas y series favoritas de TheMovieDB o elige una categoría.
            </Text>
          )
        }
      />

      <BottomBar active="search" />
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: { color: colors.text, fontSize: 22, lineHeight: 22 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: { color: colors.accentText, fontSize: 17 },
  searchInput: { flex: 1, height: '100%', color: colors.text, fontSize: 15 },
  clearIcon: { color: colors.textMuted, fontSize: 15, paddingLeft: 6 },
  listContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 40 },
  genreRow: { gap: 8, paddingHorizontal: 16, paddingBottom: 14 },
  genreChip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border },
  genreChipActive: { backgroundColor: colors.active, borderColor: colors.accent },
  genreChipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  genreChipTextActive: { color: colors.text, fontWeight: '800' },
  separator: { height: 12 },
  footerSpinner: { marginTop: 20 },
  stateSpacing: { marginTop: 60 },
  stateText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  errorText: { color: colors.danger },
  retryButton: {
    alignSelf: 'center',
    minWidth: 140,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.accentFill,
  },
  retryText: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
}));

import { Image, Pressable, Text, View } from 'react-native';

import type { MovieResult } from '@/modules/movies/api/tmdb';
import { themedStyles } from '@/theme';

export function MovieResultCard({
  movie,
  onPress,
  accessibilityDetail,
}: {
  movie: MovieResult;
  onPress?: () => void;
  // Lo que la pantalla muestra junto a la tarjeta (puesto, «Vista»): se lee con ella.
  accessibilityDetail?: string;
}) {
  const styles = useStyles();
  const yearLabel = movie.year ?? 'Año desconocido';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[movie.title, yearLabel, accessibilityDetail].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.posterWrapper}>
        {movie.posterUrl ? (
          <Image accessibilityIgnoresInvertColors source={{ uri: movie.posterUrl }} style={styles.poster} resizeMode="cover" />
        ) : (
          <View style={styles.posterPlaceholder}>
            <Text style={styles.posterPlaceholderMark}>{movie.title.charAt(0).toUpperCase()}</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text numberOfLines={2} style={styles.title}>
          {movie.title}
        </Text>
        <Text style={styles.year}>{yearLabel}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles((colors) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 14,
    padding: 10,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cardPressed: {
    backgroundColor: colors.surfacePressed,
  },
  posterWrapper: {
    width: 64,
    height: 96,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.poster,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  posterPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  posterPlaceholderMark: {
    color: colors.posterMark,
    fontSize: 26,
    fontWeight: '900',
    opacity: 0.7,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  year: {
    color: colors.textMuted,
    fontSize: 12,
  },
}));

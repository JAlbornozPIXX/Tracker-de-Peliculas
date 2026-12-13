import { type AccessibilityActionEvent, Text, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { GoldenPoster } from '@/components/golden-poster';
import type { ShameMovie } from '@/modules/watchlist/api/shame';
import { formatDays } from '@/modules/watchlist/utils/shame';
import { themedStyles } from '@/theme';

// Distancia (fracción del ancho) que hay que arrastrar para decidir.
const SWIPE_THRESHOLD = 0.3;
const POSTER_SIZE = 200;
// Lo mismo que deslizar, desde el menú de acciones de TalkBack.
const CARD_ACTIONS = [
  { name: 'keep', label: 'Mantener' },
  { name: 'remove', label: 'Quitar' },
];

/**
 * Tarjeta del repaso. Derecha mantiene (sale volando); izquierda abre las
 * opciones y la tarjeta vuelve al centro por si se cancela.
 */
export function SwipeCard({
  movie,
  onKeep,
  onLeft,
}: {
  movie: ShameMovie;
  onKeep: () => void;
  onLeft: () => void;
}) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const threshold = width * SWIPE_THRESHOLD;

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      if (event.translationX > threshold) {
        translateX.value = withTiming(width * 1.5, { duration: 220 });
        scheduleOnRN(onKeep);
      } else {
        translateX.value = withSpring(0);
        if (event.translationX < -threshold) scheduleOnRN(onLeft);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { rotate: `${interpolate(translateX.value, [-width, width], [-12, 12])}deg` },
    ],
  }));
  const keepStyle = useAnimatedStyle(() => ({ opacity: interpolate(translateX.value, [0, threshold], [0, 1], 'clamp') }));
  const leftStyle = useAnimatedStyle(() => ({ opacity: interpolate(translateX.value, [-threshold, 0], [1, 0], 'clamp') }));

  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'keep') onKeep();
    else if (event.nativeEvent.actionName === 'remove') onLeft();
  }

  const spoken = [movie.title, movie.releaseYear, `${formatDays(movie.days)} en Ver más tarde`]
    .filter(Boolean)
    .join(', ');

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible
        screenReaderFocusable
        accessibilityLabel={spoken}
        accessibilityActions={CARD_ACTIONS}
        onAccessibilityAction={handleAccessibilityAction}
        style={[styles.card, cardStyle]}>
        <GoldenPoster posterUrl={movie.posterUrl} title={movie.title} rating={null} size={POSTER_SIZE} decorative />
        <Text numberOfLines={2} style={styles.title}>
          {movie.title}
        </Text>
        {movie.releaseYear != null && <Text style={styles.meta}>{movie.releaseYear}</Text>}
        <Text style={styles.days}>{formatDays(movie.days)} en Ver más tarde</Text>

        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[styles.stamp, styles.keepStamp, keepStyle]}>
          <Text style={[styles.stampText, styles.keepText]}>MANTENER</Text>
        </Animated.View>
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[styles.stamp, styles.leftStamp, leftStyle]}>
          <Text style={[styles.stampText, styles.leftText]}>QUITAR</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const useStyles = themedStyles((colors) => ({
  card: { alignItems: 'center', padding: 20, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle },
  title: { color: colors.text, fontSize: 21, lineHeight: 27, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  days: { color: colors.gold, fontSize: 15, fontWeight: '800', marginTop: 10 },
  stamp: { position: 'absolute', top: 24, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, borderWidth: 3 },
  keepStamp: { left: 20, borderColor: colors.success, transform: [{ rotate: '-12deg' }] },
  leftStamp: { right: 20, borderColor: colors.danger, transform: [{ rotate: '12deg' }] },
  stampText: { fontSize: 18, fontWeight: '900', letterSpacing: 1 },
  keepText: { color: colors.success },
  leftText: { color: colors.danger },
}));

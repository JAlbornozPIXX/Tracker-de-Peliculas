import { useCallback } from 'react';
import { type AccessibilityActionEvent, GestureResponderEvent, Pressable, Text, View } from 'react-native';

import { ratingFromPress } from '@/modules/movies/utils/star-rating';
import { formatRating } from '@/modules/stats/utils/format';
import { themedStyles, useThemeColors } from '@/theme';
import { announce } from '@/utils/accessibility';

const STAR_COUNT = 5;
const STAR_SIZE = 36;
const QUARTER = 0.25;

// Acciones de TalkBack sobre la nota: deslizar arriba o abajo (o las teclas de
// volumen) la cambia de a un cuarto; el menú de acciones pone estrellas enteras.
const RATING_ACTIONS = [
  { name: 'increment' },
  { name: 'decrement' },
  ...[1, 2, 3, 4, 5].map((stars) => ({ name: `stars-${stars}`, label: `Calificar con ${stars}` })),
  { name: 'clear', label: 'Quitar calificación' },
];

function ratingText(value: number | null) {
  return value == null ? 'Sin calificación' : `${formatRating(value)} de 5 estrellas`;
}

function Star({ fillFraction, gold }: { fillFraction: number; gold: boolean }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const clamped = Math.max(0, Math.min(1, fillFraction));
  return (
    <View style={{ width: STAR_SIZE, height: STAR_SIZE }}>
      <Text style={[styles.starGlyph, styles.starOutline]}>☆</Text>
      <View style={[styles.starFilledClip, { width: STAR_SIZE * clamped }]}>
        <Text style={[styles.starGlyph, { color: gold ? colors.starGold : colors.star }]}>★</Text>
      </View>
    </View>
  );
}

export function StarRatingInput({ value, onChange }: { value: number | null; onChange: (next: number | null) => void }) {
  const styles = useStyles();
  const handlePress = useCallback(
    (starIndex: number, event: GestureResponderEvent) => {
      onChange(ratingFromPress(starIndex, event.nativeEvent.locationX, STAR_SIZE));
    },
    [onChange]
  );

  function setFromAssistive(next: number | null) {
    onChange(next);
    announce(ratingText(next));
  }

  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    const { actionName } = event.nativeEvent;
    if (actionName === 'increment') {
      setFromAssistive(Math.min(STAR_COUNT, (value ?? 0) + QUARTER));
    } else if (actionName === 'decrement') {
      // Bajar no la quita: para eso está «Quitar calificación».
      if (value != null) setFromAssistive(Math.max(QUARTER, value - QUARTER));
    } else if (actionName === 'clear') {
      setFromAssistive(null);
    } else if (actionName.startsWith('stars-')) {
      setFromAssistive(Number(actionName.slice('stars-'.length)));
    }
  }

  const isPerfect = value === 5;

  return (
    <View style={[styles.frame, isPerfect && styles.goldFrame]}>
      <View style={styles.row}>
        {Array.from({ length: STAR_COUNT }).map((_, index) => (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityLabel={`Calificar ${index + 1} de 5 estrellas`}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={(event) => handlePress(index, event)}
            style={styles.starSlot}>
            <Star fillFraction={value == null ? 0 : value - index} gold={isPerfect} />
          </Pressable>
        ))}
      </View>
      <View style={styles.footerRow}>
        {/* Sin min ni max: TalkBack leería el número de cuartos («17») en vez de las estrellas. */}
        <View
          accessible
          screenReaderFocusable
          accessibilityRole="adjustable"
          accessibilityLabel="Tu calificación"
          accessibilityValue={{ text: ratingText(value) }}
          accessibilityActions={RATING_ACTIONS}
          onAccessibilityAction={handleAccessibilityAction}>
          {/* TalkBack se quedaba en este texto en vez del control. */}
          <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.valueLabel}>
            {value != null ? `${value.toFixed(2)} / 5.00` : 'Sin calificación'}
          </Text>
        </View>
        {value != null && (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onChange(null)}>
            <Text style={styles.clearLabel}>Quitar calificación</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  frame: { borderRadius: 16, padding: 12, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.surface },
  // El borde más grueso se descuenta del padding: llegar a 5 estrellas no cambia el tamaño.
  goldFrame: { borderColor: colors.starGold, borderWidth: 2, padding: 11, backgroundColor: colors.starGoldSurface },
  row: { flexDirection: 'row', gap: 6 },
  starSlot: { width: STAR_SIZE, height: STAR_SIZE },
  starGlyph: { fontSize: STAR_SIZE - 4, lineHeight: STAR_SIZE, position: 'absolute', left: 0, top: 0 },
  starOutline: { color: colors.starOutline },
  starFilledClip: { position: 'absolute', left: 0, top: 0, height: STAR_SIZE, overflow: 'hidden' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  valueLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  clearLabel: { color: colors.danger, fontSize: 12, fontWeight: '700' },
}));

import { Text, View } from 'react-native';

import { themedStyles } from '@/theme';
import { progressRatio } from '@/utils/progress';

/**
 * Barra de avance "label · done de total". Con total 0 muestra "0 de 0" y la
 * barra vacía. done puede superar a total (p. ej. un reto sobrecumplido): el
 * texto muestra el número real y la barra queda llena.
 */
export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const styles = useStyles();
  const ratio = progressRatio(done, total);
  const complete = total > 0 && done >= total;

  return (
    <View
      accessible
      screenReaderFocusable
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: Math.min(done, total), text: `${done} de ${total}` }}
      style={styles.wrap}>
      {/* La barra ya dice etiqueta y avance: los textos de dentro se ocultan. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.textRow}>
        <Text numberOfLines={1} style={styles.label}>
          {label}
        </Text>
        <Text style={[styles.count, complete && styles.countDone]}>
          {done} de {total}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }, complete && styles.fillDone]} />
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  wrap: { gap: 8 },
  textRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  label: { flex: 1, color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  count: { color: colors.accentText, fontSize: 13, fontWeight: '800' },
  countDone: { color: colors.success },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  fillDone: { backgroundColor: colors.success },
}));

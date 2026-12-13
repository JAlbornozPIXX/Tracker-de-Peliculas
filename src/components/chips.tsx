import { Pressable, ScrollView, Text, View } from 'react-native';

import { themedStyles } from '@/theme';

export type ChipOption<K> = { key: K; label: string; accessibilityLabel?: string };

/**
 * Fila de chips de selección única. Con scroll la fila se desliza en
 * horizontal; sin él los chips pasan a la línea siguiente.
 */
export function Chips<K extends string | number | null>({
  options,
  value,
  onChange,
  scroll = false,
}: {
  options: readonly ChipOption<K>[];
  value: K;
  onChange: (next: K) => void;
  scroll?: boolean;
}) {
  const styles = useStyles();
  const chips = options.map((option) => {
    const selected = option.key === value;
    return (
      <Pressable
        key={String(option.key)}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={option.accessibilityLabel ?? option.label}
        hitSlop={4}
        onPress={() => onChange(option.key)}
        style={[styles.chip, selected && styles.chipActive]}>
        <Text style={[styles.chipText, selected && styles.chipTextActive]}>{option.label}</Text>
      </Pressable>
    );
  });

  if (scroll) {
    return (
      <ScrollView
        horizontal
        accessibilityRole="radiogroup"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}>
        {chips}
      </ScrollView>
    );
  }
  return (
    <View accessibilityRole="radiogroup" style={styles.wrap}>
      {chips}
    </View>
  );
}

/**
 * Fila de chips de selección múltiple que se desliza en horizontal. Con max
 * los chips no elegidos se deshabilitan al llegar al tope.
 */
export function ToggleChips<K extends string | number>({
  options,
  values,
  onChange,
  max,
}: {
  options: readonly ChipOption<K>[];
  values: readonly K[];
  onChange: (next: K[]) => void;
  max?: number;
}) {
  const styles = useStyles();
  const full = max != null && values.length >= max;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((option) => {
        const selected = values.includes(option.key);
        const disabled = full && !selected;
        return (
          <Pressable
            key={String(option.key)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected, disabled }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            disabled={disabled}
            hitSlop={4}
            onPress={() => onChange(selected ? values.filter((v) => v !== option.key) : [...values, option.key])}
            style={[styles.chip, selected && styles.chipActive, disabled && styles.chipDisabled]}>
            <Text style={[styles.chipText, selected && styles.chipTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = themedStyles((colors) => ({
  chipDisabled: { opacity: 0.4 },
  row: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.active, borderColor: colors.accent },
  chipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.text, fontWeight: '800' },
}));

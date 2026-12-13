import { Pressable, Text, View } from 'react-native';

import { STATUS_OPTIONS, StatusKey } from '@/modules/movies/constants/status';
import { themedStyles } from '@/theme';

export function StatusPicker({ value, onChange }: { value: StatusKey | null; onChange: (next: StatusKey) => void }) {
  const styles = useStyles();

  return (
    <View style={styles.wrap}>
      {STATUS_OPTIONS.map((option) => {
        const active = value === option.key;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            hitSlop={4}
            onPress={() => onChange(option.key)}
            style={[styles.chip, active && styles.chipActive]}>
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.active, borderColor: colors.accent },
  chipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.text, fontWeight: '800' },
}));

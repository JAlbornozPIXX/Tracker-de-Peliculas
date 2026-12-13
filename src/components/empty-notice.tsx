import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '@/theme';

/**
 * Aviso para una sección o búsqueda sin resultados, con una acción opcional
 * para salir de ahí (p. ej. "Cambiar filtro"). Nunca dejar la pantalla en blanco.
 */
export function EmptyNotice({
  title,
  copy,
  actionLabel,
  onAction,
}: {
  title: string;
  copy?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const styles = useStyles();

  return (
    <View accessibilityLiveRegion="polite" style={styles.panel}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {copy && <Text style={styles.copy}>{copy}</Text>}
      {actionLabel && onAction && (
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.button}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  panel: { backgroundColor: colors.surface, borderRadius: 15, borderWidth: 1, borderColor: colors.borderSubtle, padding: 18, gap: 6 },
  title: { color: colors.text, fontSize: 15, fontWeight: '700' },
  copy: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  button: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.accentFill },
  buttonText: { color: colors.onAccent, fontSize: 13, fontWeight: '800' },
}));

import { Pressable, StyleSheet } from 'react-native';

import { useThemeColors } from '@/theme';

/**
 * Fondo oscurecido de un diálogo u hoja: tocarlo lo cierra. TalkBack lo salta,
 * porque el diálogo ya tiene su botón para cerrar (además del atrás de
 * Android). Cuando no lo tiene, closeLabel lo anuncia como botón.
 */
export function ModalBackdrop({
  onPress,
  disabled,
  closeLabel,
}: {
  onPress: () => void;
  disabled?: boolean;
  closeLabel?: string;
}) {
  const colors = useThemeColors();
  const hidden = closeLabel == null;

  return (
    <Pressable
      accessible={!hidden}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'yes'}
      accessibilityRole={hidden ? undefined : 'button'}
      accessibilityLabel={closeLabel}
      disabled={disabled}
      onPress={onPress}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop }]}
    />
  );
}

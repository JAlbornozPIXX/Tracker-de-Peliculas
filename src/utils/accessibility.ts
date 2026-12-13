import { AccessibilityInfo, Platform, type TextInputProps } from 'react-native';

/**
 * Lo lee TalkBack (o VoiceOver) sin mover el foco: resultados que aparecen,
 * avisos que se van solos o errores de un formulario. Sin lector de pantalla
 * no hace nada.
 */
export function announce(message: string) {
  if (message) AccessibilityInfo.announceForAccessibility(message);
}

/**
 * Nombre de un campo de texto para el lector de pantalla.
 *
 * En Android accessibilityLabel reemplaza lo escrito (TalkBack deja de
 * leerlo), así que un campo con texto visible que lo nombra se enlaza con él
 * (labelId es su nativeID) y uno sin él solo lleva la etiqueta mientras está
 * vacío. La etiqueta vacía, y no ausente, es lo que borra la anterior.
 */
export function inputLabel(label: string, { value, labelId }: { value: string; labelId?: string }): TextInputProps {
  if (Platform.OS !== 'android') return { accessibilityLabel: label };
  if (labelId) return { accessibilityLabelledBy: labelId };
  return { accessibilityLabel: value ? '' : label };
}

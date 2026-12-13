import { useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { themedStyles } from '@/theme';

/**
 * Botón de volver de las zonas que se abren desde Inicio (Azar, Pila,
 * Ranking, Estadísticas, Retos, Wrapped). Usa dismissTo como la barra
 * inferior, así siempre se llega a Inicio sin acumular pantallas.
 */
export function HomeBackButton() {
  const router = useRouter();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver al inicio"
      hitSlop={6}
      onPress={() => router.dismissTo('/explore')}
      style={styles.button}>
      <Text style={styles.icon}>‹</Text>
    </Pressable>
  );
}

const useStyles = themedStyles((colors) => ({
  button: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  icon: { color: colors.text, fontSize: 22, lineHeight: 22 },
}));

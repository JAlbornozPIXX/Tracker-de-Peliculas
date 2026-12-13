import { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';

import { darkColors, lightColors, type ColorScheme, type ThemeColors } from './colors';

export type ThemeValue = {
  scheme: ColorScheme;
  colors: ThemeColors;
  setScheme: (next: ColorScheme) => void;
};

// Sin AppThemeProvider (por ejemplo en las pruebas) se usa el tema oscuro.
export const ThemeContext = createContext<ThemeValue>({
  scheme: 'dark',
  colors: darkColors,
  setScheme: () => {},
});

export function useAppTheme(): ThemeValue {
  return useContext(ThemeContext);
}

export function useThemeColors(): ThemeColors {
  return useContext(ThemeContext).colors;
}

// Lo mismo que acepta StyleSheet.create: así fontWeight o flexDirection no se
// ensanchan a string.
type Styles = Parameters<typeof StyleSheet.create>[0];

/**
 * Hoja de estilos para los dos temas. Se escribe una vez, en función de los
 * colores, y el hook que devuelve entrega la del tema activo:
 *
 *   const useStyles = themedStyles((colors) => ({ title: { color: colors.text } }));
 *   const styles = useStyles(); // dentro del componente
 */
export function themedStyles<T extends Styles>(factory: (colors: ThemeColors) => T & Styles) {
  const sheets = {
    dark: StyleSheet.create(factory(darkColors)),
    light: StyleSheet.create(factory(lightColors)),
  };
  return function useStyles() {
    return sheets[useContext(ThemeContext).scheme];
  };
}

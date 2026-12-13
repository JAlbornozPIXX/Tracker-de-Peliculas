import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { Appearance, AppState } from 'react-native';

import { themes, type ColorScheme } from './colors';
import { ThemeContext } from './theme-context';

export const THEME_STORAGE_KEY = 'cineteca.theme';

// Avisos, selector de fecha, teclado y barras del sistema son nativos: se les
// indica el tema elegido aunque el teléfono use otro.
function applyNativeScheme(scheme: ColorScheme) {
  // En web estas dos funciones no existen o no hacen nada.
  Appearance.setColorScheme?.(scheme);
  SystemUI.setBackgroundColorAsync(themes[scheme].background).catch(() => {});
}

/**
 * Tema elegido en el Perfil, guardado en el teléfono. Sin elección la app
 * sigue en oscuro, como siempre.
 */
export function AppThemeProvider({ children }: PropsWithChildren) {
  // null mientras se lee la preferencia.
  const [scheme, setStoredScheme] = useState<ColorScheme | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .catch(() => null)
      .then((stored) => {
        if (active) setStoredScheme(stored === 'light' ? 'light' : 'dark');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!scheme) return;
    applyNativeScheme(scheme);
    // Si Android recrea la actividad vuelve al tema del sistema: se reaplica.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') applyNativeScheme(scheme);
    });
    return () => subscription.remove();
  }, [scheme]);

  const setScheme = useCallback((next: ColorScheme) => {
    setStoredScheme(next);
    // Si no se puede guardar, el tema igual vale hasta cerrar la app.
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo(
    () => (scheme ? { scheme, colors: themes[scheme], setScheme } : null),
    [scheme, setScheme]
  );

  // Mientras tanto sigue a la vista el splash nativo, así no parpadea el tema.
  if (!value) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

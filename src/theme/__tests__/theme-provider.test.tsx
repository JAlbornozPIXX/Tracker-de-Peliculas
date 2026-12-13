import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import Profile from '@/modules/profile/pages/Profile';
import { darkColors, lightColors } from '@/theme/colors';
import { AppThemeProvider, THEME_STORAGE_KEY } from '@/theme/theme-provider';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('@/modules/auth/context/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'user-1', email: 'ana@ejemplo.com' } }, signOut: jest.fn() }),
}));
jest.mock('@/modules/profile/api/profile', () => ({
  getProfile: jest.fn(async () => ({ displayName: 'Ana', avatarUrl: null })),
  updateDisplayName: jest.fn(),
  uploadAvatar: jest.fn(),
}));

let mounted: ReactTestRenderer | null = null;

async function renderProfile() {
  await act(async () => {
    mounted = create(
      <AppThemeProvider>
        <Profile />
      </AppThemeProvider>
    );
  });
  return mounted!;
}

// El chip de tema con esa etiqueta.
function themeChip(renderer: ReactTestRenderer, label: string) {
  return renderer.root.findAll(
    (node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function'
  )[0];
}

// Color con que se pinta el título de la pantalla.
function titleColor(renderer: ReactTestRenderer) {
  const title = renderer.root.findAllByType(Text).find((text) => text.props.children === 'Perfil')!;
  return [title.props.style].flat()[0].color;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
});

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  jest.restoreAllMocks();
});

describe('tema claro y oscuro', () => {
  it('sin elección guardada usa el oscuro, como antes', async () => {
    const profile = await renderProfile();

    expect(titleColor(profile)).toBe(darkColors.text);
    expect(themeChip(profile, 'Tema oscuro').props.accessibilityState).toEqual({ checked: true });
    expect(themeChip(profile, 'Tema claro').props.accessibilityState).toEqual({ checked: false });
    expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');
  });

  it('al elegir Claro en el Perfil cambia los colores, avisa al sistema y lo guarda', async () => {
    const profile = await renderProfile();

    await act(async () => {
      themeChip(profile, 'Tema claro').props.onPress();
    });

    expect(titleColor(profile)).toBe(lightColors.text);
    expect(themeChip(profile, 'Tema claro').props.accessibilityState).toEqual({ checked: true });
    expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('light');
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('la siguiente vez abre con el tema que se dejó', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'light');

    const profile = await renderProfile();

    expect(titleColor(profile)).toBe(lightColors.text);
  });
});

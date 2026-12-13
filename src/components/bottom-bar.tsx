import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { themedStyles } from '@/theme';

export type BottomBarTab = 'home' | 'search' | 'lists' | 'profile';

// Espacio que el contenido con scroll debe dejar libre al final (además del
// inset inferior) para que la barra flotante no tape los últimos elementos.
export const BOTTOM_BAR_SPACE = 112;

const TAB_ROUTES = { search: '/search', lists: '/lists' } as const;

const TABS: { key: BottomBarTab; icon: string; label: string }[] = [
  { key: 'home', icon: '⌂', label: 'Inicio' },
  { key: 'search', icon: '⌕', label: 'Descubre' },
  { key: 'lists', icon: '≡', label: 'Listas' },
  { key: 'profile', icon: '●', label: 'Perfil' },
];

export function BottomBar({ active }: { active: BottomBarTab }) {
  const router = useRouter();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Con el teclado abierto la barra quedaría encima de los resultados.
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  function handlePress(tab: BottomBarTab) {
    if (tab === active) return;
    if (tab === 'home') {
      router.dismissTo('/explore');
    } else if (tab === 'profile') {
      router.push('/profile');
    } else if (active === 'home') {
      router.push(TAB_ROUTES[tab]);
    } else {
      // Entre Descubre y Listas se reemplaza la pantalla para que "volver"
      // siempre regrese a Inicio en vez de acumular pantallas.
      router.replace(TAB_ROUTES[tab]);
    }
  }

  if (keyboardVisible) return null;

  return (
    <View accessibilityRole="tablist" style={[styles.bottomBar, { bottom: Math.max(insets.bottom + 12, 18) }]}>
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
            onPress={() => handlePress(tab.key)}
            style={[styles.tab, isActive && styles.activeTab]}>
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={isActive ? styles.activeTabText : styles.tabText}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  bottomBar: { position: 'absolute', left: 18, right: 18, bottom: 18, height: 70, borderRadius: 28, backgroundColor: colors.bar, borderWidth: 1, borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 8 },
  tab: { alignItems: 'center', justifyContent: 'center', minWidth: 62, minHeight: 48, gap: 4 },
  activeTab: { backgroundColor: colors.active, borderRadius: 22, paddingVertical: 8, paddingHorizontal: 13 },
  tabIcon: { color: colors.textSoft, fontSize: 20, lineHeight: 21 },
  tabText: { color: colors.textSoft, fontSize: 10, fontWeight: '600' },
  activeTabText: { color: colors.accentText, fontSize: 10, fontWeight: '800' },
}));

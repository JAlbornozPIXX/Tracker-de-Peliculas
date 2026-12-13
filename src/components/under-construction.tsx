import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyNotice } from '@/components/empty-notice';
import { HomeBackButton } from '@/components/home-back-button';
import { themedStyles } from '@/theme';

// Pantalla provisoria para una zona que todavía no está hecha.
export function UnderConstruction({ title }: { title: string }) {
  const styles = useStyles();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <HomeBackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </View>
      <View style={styles.body}>
        <EmptyNotice title="En construcción" copy="Esta sección todavía no está lista. Vuelve pronto." />
      </View>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  title: { flex: 1, color: colors.text, fontSize: 21, fontWeight: '800' },
  body: { paddingHorizontal: 16, paddingTop: 4 },
}));

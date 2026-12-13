import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { themedStyles } from '@/theme';

type ProfileAvatarProps = {
  avatarUrl: string | null;
  label: string;
  size?: number;
  loading?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
};

export function ProfileAvatar({
  avatarUrl,
  label,
  size = 72,
  loading = false,
  accessibilityLabel = 'Cambiar foto de perfil',
  onPress,
}: ProfileAvatarProps) {
  const styles = useStyles();
  const initial = label.trim().charAt(0).toUpperCase() || '?';
  const dimensionStyle = { width: size, height: size, borderRadius: size / 2 };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: loading }}
      hitSlop={6}
      onPress={onPress}
      style={[styles.wrapper, dimensionStyle]}>
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={[styles.image, dimensionStyle]} contentFit="cover" transition={150} />
      ) : (
        <View style={[styles.placeholder, dimensionStyle]}>
          <Text style={[styles.initial, { fontSize: size * 0.36 }]}>{initial}</Text>
        </View>
      )}
      {loading && (
        <View style={[styles.overlay, dimensionStyle]}>
          <ActivityIndicator color="#FFFFFF" size="small" />
        </View>
      )}
    </Pressable>
  );
}

const useStyles = themedStyles((colors) => ({
  wrapper: { overflow: 'hidden', borderWidth: 1, borderColor: colors.avatarBorder },
  image: { backgroundColor: colors.poster },
  placeholder: { backgroundColor: colors.avatar, alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.avatarInitial, fontWeight: '800' },
  // Velo oscuro en ambos temas: encima va el indicador blanco de carga.
  overlay: { position: 'absolute', top: 0, left: 0, backgroundColor: 'rgba(11,11,15,0.55)', alignItems: 'center', justifyContent: 'center' },
}));

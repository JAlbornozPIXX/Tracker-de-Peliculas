import { Pressable, StyleProp, Text, ViewStyle } from 'react-native';

import { FontSize, Radius, Spacing, themedStyles } from '@/theme';

export interface AuthButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'link';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AuthButton({ label, onPress, variant = 'primary', disabled, style }: AuthButtonProps) {
  const styles = useStyles();

  if (variant === 'link') {
    return (
      <Pressable
        accessibilityRole="link"
        hitSlop={8}
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [pressed && styles.linkPressed, style]}>
        <Text style={styles.linkText}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && styles.primaryButtonPressed,
        disabled && styles.primaryButtonDisabled,
        style,
      ]}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles((colors) => ({
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    width: '100%',
  },
  primaryButtonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryText: {
    color: colors.onAccent,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  linkPressed: {
    opacity: 0.6,
  },
  linkText: {
    color: colors.link,
    fontSize: FontSize.sm,
    fontWeight: '500',
  },
}));

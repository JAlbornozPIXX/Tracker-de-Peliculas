import { useId } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';

import { FontSize, Radius, Spacing, themedStyles, useThemeColors } from '@/theme';
import { inputLabel } from '@/utils/accessibility';

export interface AuthTextFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  description?: string;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
}

export function AuthTextField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  description,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  autoComplete,
  textContentType,
  returnKeyType,
  onSubmitEditing,
}: AuthTextFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const labelId = useId();
  const hasError = Boolean(error);
  const helperText = error ?? description;

  return (
    <View style={styles.container}>
      <Text nativeID={labelId} style={styles.label}>
        {label}
      </Text>
      <TextInput
        {...inputLabel(label, { value, labelId })}
        style={[styles.input, hasError && styles.inputError]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        textContentType={textContentType}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
      />
      {helperText ? (
        <Text style={[styles.helperText, hasError && styles.errorText]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  container: {
    gap: Spacing.xs,
  },
  label: {
    color: colors.textSecondary,
    fontSize: FontSize.sm,
  },
  input: {
    backgroundColor: colors.input,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    color: colors.text,
    fontSize: FontSize.md,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerSurface,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: FontSize.xs,
  },
  errorText: {
    color: colors.danger,
  },
}));

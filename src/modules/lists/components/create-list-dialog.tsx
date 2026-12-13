import { useId, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chips } from '@/components/chips';
import { ModalBackdrop } from '@/components/modal-backdrop';
import { createList, LIST_NAME_MAX } from '@/modules/lists/api/lists';
import { LIST_KINDS, ListKind } from '@/modules/lists/constants/kinds';
import { themedStyles, useThemeColors } from '@/theme';
import { inputLabel } from '@/utils/accessibility';
import { showAlert } from '@/utils/alert';

/**
 * Diálogo para crear una lista pidiendo nombre y tipo. Se abre con el tipo de
 * la pestaña en la que está el usuario. Se monta solo mientras está abierto,
 * así cada apertura empieza vacía.
 */
export function CreateListDialog({
  userId,
  initialKind,
  onClose,
  onCreated,
}: {
  userId: string;
  initialKind: ListKind;
  onClose: () => void;
  onCreated: (list: { id: number; name: string; kind: ListKind }) => void;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useThemeColors();
  const titleId = useId();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ListKind>(initialKind);
  const [saving, setSaving] = useState(false);

  const trimmedName = name.trim();
  const canCreate = trimmedName.length > 0 && !saving;

  async function handleCreate() {
    if (!canCreate) return;
    setSaving(true);
    const { data, error } = await createList(userId, trimmedName, kind);
    setSaving(false);
    if (error) {
      showAlert('No se pudo crear la lista', error.message);
      return;
    }
    onCreated(data);
  }

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="fade"
      visible
      onRequestClose={() => {
        if (!saving) onClose();
      }}>
      <ModalBackdrop disabled={saving} onPress={onClose} />
      <View style={[styles.dialog, { top: insets.top + 90 }]}>
        <Text nativeID={titleId} accessibilityRole="header" style={styles.title}>
          Nueva lista
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={LIST_NAME_MAX}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleCreate}
          placeholder="Nombre de la lista"
          placeholderTextColor={colors.placeholder}
          {...inputLabel('Nombre de la lista', { value: name, labelId: titleId })}
          style={styles.input}
        />
        <Text style={styles.label}>Tipo</Text>
        <Chips options={LIST_KINDS} value={kind} onChange={setKind} />
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={styles.button}>
            <Text style={styles.buttonText}>Cancelar</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canCreate }}
            disabled={!canCreate}
            onPress={handleCreate}
            style={[styles.button, styles.buttonPrimary, !canCreate && styles.buttonDisabled]}>
            <Text style={[styles.buttonText, styles.buttonPrimaryText]}>{saving ? 'Creando…' : 'Crear'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles((colors) => ({
  dialog: { position: 'absolute', left: 24, right: 24, padding: 18, borderRadius: 18, backgroundColor: colors.overlay, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  label: { color: colors.textSoft, fontSize: 13, fontWeight: '700', marginTop: 16, marginBottom: 10 },
  input: { height: 46, marginTop: 14, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 14 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  button: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  buttonText: { color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  buttonPrimary: { backgroundColor: colors.accentFill, borderColor: colors.accentFill },
  buttonPrimaryText: { color: colors.onAccent },
  buttonDisabled: { opacity: 0.45 },
}));

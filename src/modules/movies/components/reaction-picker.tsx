import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalBackdrop } from '@/components/modal-backdrop';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { createReaction, getReactions, Reaction, REACTION_EMOJI_MAX, REACTION_NAME_MAX } from '@/modules/movies/api/reactions';
import { themedStyles, useThemeColors } from '@/theme';
import { inputLabel } from '@/utils/accessibility';
import { errorMessage, showAlert } from '@/utils/alert';

const PREVIEW_COUNT = 3;

/**
 * Botón que muestra los calificadores marcados y abre un Modal para activar,
 * desactivar o crear calificadores. Solo marca la selección: la ficha la
 * guarda al tocar Guardar. Crear uno nuevo sí se guarda al instante y queda
 * marcado.
 */
export function ReactionPicker({
  selectedIds,
  onToggle,
}: {
  selectedIds: number[];
  onToggle: (reactionId: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useThemeColors();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dialog, setDialog] = useState<'none' | 'pick' | 'create'>('none');
  const [draftEmoji, setDraftEmoji] = useState('');
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);

  const trimmedEmoji = draftEmoji.trim();
  const trimmedName = draftName.trim();
  const canCreate = trimmedEmoji.length > 0 && trimmedName.length > 0 && !saving;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getReactions()
      .then((allReactions) => {
        if (!active) return;
        setReactions(allReactions);
        setLoaded(true);
      })
      .catch((err) => showAlert('No se pudieron cargar los calificadores', errorMessage(err)));
    return () => {
      active = false;
    };
  }, [userId]);

  function openCreate() {
    setDraftEmoji('');
    setDraftName('');
    setDialog('create');
  }

  async function handleCreate() {
    if (!canCreate || !userId) return;
    setSaving(true);
    const { data, error } = await createReaction(userId, trimmedEmoji, trimmedName);
    setSaving(false);
    if (error) {
      showAlert('No se pudo crear el calificador', error.message);
      return;
    }
    setReactions((current) => [...current, data]);
    setDialog('pick');
    // Lo normal al crear uno es querer usarlo en esta película.
    onToggle(data.id);
  }

  const selectedReactions = reactions.filter((reaction) => selectedIds.includes(reaction.id));
  const hiddenCount = selectedReactions.length - PREVIEW_COUNT;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          selectedReactions.length > 0
            ? `Calificadores: ${selectedReactions.map((reaction) => reaction.name).join(', ')}`
            : 'Agregar calificadores'
        }
        disabled={!loaded}
        onPress={() => setDialog('pick')}
        style={[styles.button, selectedReactions.length > 0 && styles.buttonActive]}>
        {selectedReactions.length > 0 ? (
          <Text style={styles.buttonEmoji}>
            {selectedReactions
              .slice(0, PREVIEW_COUNT)
              .map((reaction) => reaction.emoji)
              .join(' ')}
            {hiddenCount > 0 && <Text style={styles.buttonMore}> +{hiddenCount}</Text>}
          </Text>
        ) : (
          <Text style={styles.buttonEmoji}>
            🙂<Text style={styles.buttonMore}> +</Text>
          </Text>
        )}
      </Pressable>

      <Modal
        transparent
        statusBarTranslucent
        animationType="fade"
        visible={dialog !== 'none'}
        onRequestClose={() => {
          if (!saving) setDialog('none');
        }}>
        <ModalBackdrop disabled={saving} onPress={() => setDialog('none')} />

        {dialog === 'pick' && (
          <View style={[styles.dialog, { top: insets.top + 110 }]}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              Calificadores
            </Text>
            <Text style={styles.dialogCopy}>Solo tú ves los calificadores que marcas. Se guardan al tocar Guardar.</Text>
            <View style={styles.wrap}>
              {reactions.map((reaction) => {
                const active = selectedIds.includes(reaction.id);
                return (
                  <Pressable
                    key={reaction.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={reaction.name}
                    onPress={() => onToggle(reaction.id)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {reaction.emoji} {reaction.name}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable accessibilityRole="button" onPress={openCreate} style={[styles.chip, styles.chipCreate]}>
                <Text style={styles.chipCreateText}>+ Crear uno nuevo</Text>
              </Pressable>
            </View>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" onPress={() => setDialog('none')} style={styles.dialogButton}>
                <Text style={styles.dialogButtonText}>Listo</Text>
              </Pressable>
            </View>
          </View>
        )}

        {dialog === 'create' && (
          <View style={[styles.dialog, { top: insets.top + 110 }]}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              Nuevo calificador
            </Text>
            <View style={styles.createRow}>
              <TextInput
                value={draftEmoji}
                onChangeText={setDraftEmoji}
                maxLength={REACTION_EMOJI_MAX}
                autoFocus
                placeholder="🎬"
                placeholderTextColor={colors.placeholder}
                {...inputLabel('Emoji del calificador', { value: draftEmoji })}
                style={[styles.dialogInput, styles.emojiInput]}
              />
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
                maxLength={REACTION_NAME_MAX}
                returnKeyType="done"
                onSubmitEditing={handleCreate}
                placeholder="Nombre"
                placeholderTextColor={colors.placeholder}
                {...inputLabel('Nombre del calificador', { value: draftName })}
                style={[styles.dialogInput, styles.nameInput]}
              />
            </View>
            <Text style={styles.counter}>
              {draftName.length} / {REACTION_NAME_MAX}
            </Text>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => setDialog('pick')} style={styles.dialogButton}>
                <Text style={styles.dialogButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canCreate }}
                disabled={!canCreate}
                onPress={handleCreate}
                style={[styles.dialogButton, styles.dialogButtonPrimary, !canCreate && styles.dialogButtonDisabled]}>
                <Text style={[styles.dialogButtonText, styles.dialogButtonPrimaryText]}>
                  {saving ? 'Creando…' : 'Crear'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </Modal>
    </>
  );
}

const useStyles = themedStyles((colors) => ({
  button: { minWidth: 56, height: 56, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle, alignItems: 'center', justifyContent: 'center' },
  buttonActive: { borderColor: colors.accent, backgroundColor: colors.active },
  buttonEmoji: { fontSize: 20, color: colors.text },
  buttonMore: { fontSize: 13, color: colors.textSecondary, fontWeight: '800' },
  dialog: { position: 'absolute', left: 24, right: 24, padding: 18, borderRadius: 18, backgroundColor: colors.overlay, borderWidth: 1, borderColor: colors.border },
  dialogTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  dialogCopy: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.active, borderColor: colors.accent },
  chipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.text, fontWeight: '800' },
  chipCreate: { borderStyle: 'dashed', borderColor: colors.borderDashed },
  chipCreateText: { color: colors.accentText, fontSize: 13, fontWeight: '700' },
  createRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  dialogInput: { height: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 14 },
  emojiInput: { width: 64, textAlign: 'center', fontSize: 20 },
  nameInput: { flex: 1 },
  counter: { color: colors.textMuted, fontSize: 11, textAlign: 'right', marginTop: 6 },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  dialogButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  dialogButtonText: { color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  dialogButtonPrimary: { backgroundColor: colors.accentFill, borderColor: colors.accentFill },
  dialogButtonPrimaryText: { color: colors.onAccent },
  dialogButtonDisabled: { opacity: 0.45 },
}));

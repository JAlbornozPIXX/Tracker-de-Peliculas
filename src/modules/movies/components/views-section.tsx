import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalBackdrop } from '@/components/modal-backdrop';
import type { ViewEntry } from '@/modules/movies/api/views';
import { DateField } from '@/modules/movies/components/date-field';
import { formatViewCount, formatViewDate, toLocalDateString } from '@/modules/movies/utils/view-date';
import { themedStyles } from '@/theme';
import { announce } from '@/utils/accessibility';
import { errorMessage, showAlert } from '@/utils/alert';

/**
 * Resumen "Vista N veces · última: fecha", lista de vistas con borrado y
 * botón para registrar una nueva. Alert con botones no funciona en web, así
 * que el formulario y la confirmación se muestran en un Modal propio.
 */
export function ViewsSection({
  views,
  onAdd,
  onDelete,
}: {
  views: ViewEntry[];
  onAdd: (viewedOn: string) => Promise<void>;
  onDelete: (viewId: number) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();

  const [dialog, setDialog] = useState<'none' | 'add' | 'delete'>('none');
  const [draftDate, setDraftDate] = useState('');
  const [pendingDelete, setPendingDelete] = useState<ViewEntry | null>(null);
  const [saving, setSaving] = useState(false);

  // Se recalcula al abrir: la ficha puede quedar abierta pasada la medianoche.
  const [today, setToday] = useState(() => toLocalDateString(new Date()));

  function openAdd() {
    const now = toLocalDateString(new Date());
    setToday(now);
    setDraftDate(now);
    setDialog('add');
  }

  function openDelete(view: ViewEntry) {
    setPendingDelete(view);
    setDialog('delete');
  }

  async function handleAdd() {
    if (saving || draftDate > today) return;
    setSaving(true);
    try {
      await onAdd(draftDate);
      setDialog('none');
      announce(`Vista del ${formatViewDate(draftDate)} registrada`);
    } catch (err) {
      showAlert('No se pudo registrar la vista', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (saving || !pendingDelete) return;
    setSaving(true);
    try {
      await onDelete(pendingDelete.id);
      setDialog('none');
      announce('Vista borrada');
    } catch (err) {
      showAlert('No se pudo borrar la vista', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View>
      <Text style={styles.summary}>
        {views.length === 0
          ? 'Sin vistas registradas'
          : `${formatViewCount(views.length)} · última: ${formatViewDate(views[0].viewedOn)}`}
      </Text>

      {views.length > 0 && (
        <View style={styles.list}>
          {views.map((view) => (
            <View key={view.id} style={styles.row}>
              <Text style={styles.rowText}>
                {formatViewDate(view.viewedOn)}
                {view.source === 'auto' && <Text style={styles.rowTag}> · al terminar</Text>}
                {view.pending && <Text style={styles.rowTag}> · pendiente de sincronizar</Text>}
              </Text>
              {/* Una vista pendiente todavía no está en el servidor: se podrá borrar al subirse. */}
              {!view.pending && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Borrar la vista del ${formatViewDate(view.viewedOn)}`}
                  hitSlop={8}
                  onPress={() => openDelete(view)}
                  style={styles.deleteButton}>
                  <Text style={styles.deleteIcon}>✕</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}

      <Pressable accessibilityRole="button" onPress={openAdd} style={styles.addButton}>
        <Text style={styles.addButtonText}>+ Registrar nueva vista</Text>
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

        {dialog === 'add' && (
          <View style={[styles.dialog, { top: insets.top + 110 }]}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              Registrar nueva vista
            </Text>
            <Text style={styles.dialogCopy}>¿Qué día la viste?</Text>
            <View style={styles.dateWrap}>
              <DateField value={draftDate} max={today} onChange={setDraftDate} />
            </View>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => setDialog('none')} style={styles.dialogButton}>
                <Text style={styles.dialogButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={handleAdd}
                style={[styles.dialogButton, styles.dialogButtonPrimary, saving && styles.dialogButtonDisabled]}>
                <Text style={[styles.dialogButtonText, styles.dialogButtonPrimaryText]}>
                  {saving ? 'Guardando…' : 'Guardar'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {dialog === 'delete' && pendingDelete && (
          <View style={[styles.dialog, { top: insets.top + 110 }]}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              ¿Borrar esta vista?
            </Text>
            <Text style={styles.dialogCopy}>Se quitará la vista del {formatViewDate(pendingDelete.viewedOn)}.</Text>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => setDialog('none')} style={styles.dialogButton}>
                <Text style={styles.dialogButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={handleDelete}
                style={[styles.dialogButton, styles.dialogButtonDanger]}>
                <Text style={[styles.dialogButtonText, styles.dangerText]}>{saving ? 'Borrando…' : 'Borrar'}</Text>
              </Pressable>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const useStyles = themedStyles((colors) => ({
  summary: { color: colors.textSoft, fontSize: 14, fontWeight: '700' },
  list: { marginTop: 10, borderRadius: 15, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.surface, overflow: 'hidden' },
  // minHeight: la fila pendiente, sin botón de borrar, queda del mismo alto.
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  rowText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  rowTag: { color: colors.textMuted, fontWeight: '500' },
  deleteButton: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  deleteIcon: { color: colors.danger, fontSize: 14, fontWeight: '800' },
  addButton: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.borderDashed },
  addButtonText: { color: colors.accentText, fontSize: 13, fontWeight: '700' },
  dialog: { position: 'absolute', left: 24, right: 24, padding: 18, borderRadius: 18, backgroundColor: colors.overlay, borderWidth: 1, borderColor: colors.border },
  dialogTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  dialogCopy: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 8 },
  dateWrap: { marginTop: 14 },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  dialogButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  dialogButtonText: { color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  dialogButtonPrimary: { backgroundColor: colors.accentFill, borderColor: colors.accentFill },
  dialogButtonPrimaryText: { color: colors.onAccent },
  dialogButtonDisabled: { opacity: 0.45 },
  dialogButtonDanger: { backgroundColor: colors.dangerSurfaceSoft, borderColor: colors.danger },
  dangerText: { color: colors.danger },
}));

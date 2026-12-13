import { useId, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChipOption, Chips } from '@/components/chips';
import { ModalBackdrop } from '@/components/modal-backdrop';
import { createChallenge } from '@/modules/challenges/api/challenges';
import {
  addDays,
  Challenge,
  CHALLENGE_TITLE_MAX,
  ChallengeFilter,
  monthRange,
  validateChallenge,
  yearRange,
} from '@/modules/challenges/utils/challenges';
import type { ListSummary } from '@/modules/lists/api/lists';
import { DateField } from '@/modules/movies/components/date-field';
import { toLocalDateString } from '@/modules/movies/utils/view-date';
import { themedStyles, useThemeColors } from '@/theme';
import { inputLabel } from '@/utils/accessibility';
import { errorMessage } from '@/utils/alert';

// El selector de fecha exige un máximo; un reto puede terminar en el futuro.
const MAX_DATE = '2099-12-31';

export type ChallengeFormValues = {
  title: string;
  target: string;
  startsOn: string;
  endsOn: string;
  filter: ChallengeFilter;
};

export function emptyChallengeForm(): ChallengeFormValues {
  return { title: '', target: '', ...monthRange(toLocalDateString(new Date())), filter: {} };
}

type FilterMode = 'all' | 'genre' | 'list';
type Preset = 'month' | 'next30' | 'year' | null;

const FILTER_MODES: ChipOption<FilterMode>[] = [
  { key: 'all', label: 'Todas' },
  { key: 'genre', label: 'Un género' },
  { key: 'list', label: 'Una lista' },
];

const PRESETS: ChipOption<Preset>[] = [
  { key: 'month', label: 'Este mes' },
  { key: 'next30', label: 'Próximos 30 días' },
  { key: 'year', label: 'Este año' },
  { key: null, label: 'Otras fechas' },
];

function presetRange(preset: Exclude<Preset, null>, today: string) {
  if (preset === 'month') return monthRange(today);
  if (preset === 'year') return yearRange(today);
  return { startsOn: today, endsOn: addDays(today, 29) };
}

/**
 * Hoja para crear un reto: nombre, meta de vistas, plazo y filtro opcional
 * por género o lista. initial permite "Crear otro" a partir de uno vencido.
 * Se monta solo mientras está abierta, así cada apertura parte de initial.
 */
export function ChallengeForm({
  userId,
  initial,
  genres,
  lists,
  onClose,
  onCreated,
}: {
  userId: string;
  initial: ChallengeFormValues;
  genres: string[];
  lists: ListSummary[];
  onClose: () => void;
  onCreated: (challenge: Challenge) => void;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useThemeColors();
  const nameLabelId = useId();
  const targetLabelId = useId();
  const [values, setValues] = useState(initial);
  const [preset, setPreset] = useState<Preset>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>(
    initial.filter.genre != null ? 'genre' : initial.filter.list_id != null ? 'list' : 'all'
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update(change: Partial<ChallengeFormValues>) {
    setValues((current) => ({ ...current, ...change }));
    setError(null);
  }

  function choosePreset(next: Preset) {
    setPreset(next);
    if (next) update(presetRange(next, toLocalDateString(new Date())));
  }

  function chooseFilterMode(next: FilterMode) {
    setFilterMode(next);
    update({ filter: {} });
  }

  async function handleCreate() {
    const message =
      validateChallenge(values) ??
      (filterMode === 'genre' && values.filter.genre == null ? 'Elige un género o cuenta todas las películas.' : null) ??
      // "Crear otro" copia el filtro del reto anterior, cuya lista pudo borrarse.
      (filterMode === 'list' && !lists.some((list) => list.id === values.filter.list_id)
        ? 'Elige una lista o cuenta todas las películas.'
        : null);
    if (message) {
      setError(message);
      return;
    }

    setSaving(true);
    try {
      const challenge = await createChallenge(userId, {
        title: values.title.trim(),
        targetCount: Number(values.target.trim()),
        filter: values.filter,
        startsOn: values.startsOn,
        endsOn: values.endsOn,
      });
      onCreated(challenge);
    } catch (err) {
      const detail = errorMessage(err);
      setError(detail ? `No se pudo crear el reto: ${detail}` : 'No se pudo crear el reto.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="slide"
      visible
      onRequestClose={() => {
        if (!saving) onClose();
      }}>
      <ModalBackdrop disabled={saving} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <Text accessibilityRole="header" style={styles.sheetTitle}>
          Nuevo reto
        </Text>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text nativeID={nameLabelId} style={styles.label}>
            Nombre
          </Text>
          <TextInput
            value={values.title}
            onChangeText={(title) => update({ title })}
            maxLength={CHALLENGE_TITLE_MAX}
            placeholder="Ej.: 5 películas en octubre"
            placeholderTextColor={colors.placeholder}
            {...inputLabel('Nombre del reto', { value: values.title, labelId: nameLabelId })}
            style={styles.input}
          />

          <Text nativeID={targetLabelId} style={styles.label}>
            Meta (películas vistas)
          </Text>
          <TextInput
            value={values.target}
            onChangeText={(target) => update({ target })}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="5"
            placeholderTextColor={colors.placeholder}
            {...inputLabel('Meta de películas vistas', { value: values.target, labelId: targetLabelId })}
            style={[styles.input, styles.targetInput]}
          />

          <Text accessibilityRole="header" style={styles.label}>
            Plazo
          </Text>
          <Chips options={PRESETS} value={preset} onChange={choosePreset} scroll />
          <View style={styles.dates}>
            <View style={styles.dateColumn}>
              <Text style={styles.dateLabel}>Inicio</Text>
              <DateField
                label="Inicio del reto"
                value={values.startsOn}
                max={MAX_DATE}
                onChange={(startsOn) => {
                  setPreset(null);
                  update({ startsOn });
                }}
              />
            </View>
            <View style={styles.dateColumn}>
              <Text style={styles.dateLabel}>Término</Text>
              <DateField
                label="Término del reto"
                value={values.endsOn}
                max={MAX_DATE}
                onChange={(endsOn) => {
                  setPreset(null);
                  update({ endsOn });
                }}
              />
            </View>
          </View>

          <Text accessibilityRole="header" style={styles.label}>
            Qué películas cuentan
          </Text>
          <Chips options={FILTER_MODES} value={filterMode} onChange={chooseFilterMode} />
          {filterMode === 'genre' && (
            <View style={styles.subChips}>
              {genres.length > 0 ? (
                <Chips
                  options={genres.map((genre) => ({ key: genre, label: genre }))}
                  value={values.filter.genre ?? null}
                  onChange={(genre) => update({ filter: genre ? { genre } : {} })}
                  scroll
                />
              ) : (
                <Text style={styles.hint}>Todavía no hay géneros en tu catálogo.</Text>
              )}
            </View>
          )}
          {filterMode === 'list' && (
            <View style={styles.subChips}>
              {lists.length > 0 ? (
                <Chips
                  options={lists.map((list) => ({ key: list.id, label: list.name }))}
                  value={values.filter.list_id ?? null}
                  onChange={(listId) => update({ filter: listId != null ? { list_id: listId } : {} })}
                  scroll
                />
              ) : (
                <Text style={styles.hint}>Todavía no tienes listas.</Text>
              )}
            </View>
          )}

          {error && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.error}>
              {error}
            </Text>
          )}
        </ScrollView>

        <View style={styles.actions}>
          <Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={styles.button}>
            <Text style={styles.buttonText}>Cancelar</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleCreate}
            style={[styles.button, styles.buttonPrimary, saving && styles.buttonDisabled]}>
            <Text style={[styles.buttonText, styles.buttonPrimaryText]}>{saving ? 'Creando…' : 'Crear reto'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles((colors) => ({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '88%', paddingTop: 18, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.overlay, borderWidth: 1, borderColor: colors.border },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '800', paddingHorizontal: 18 },
  content: { paddingHorizontal: 18, paddingBottom: 8 },
  label: { color: colors.textSoft, fontSize: 13, fontWeight: '700', marginTop: 18, marginBottom: 10 },
  input: { height: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 14 },
  targetInput: { width: 110 },
  dates: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 },
  dateColumn: { gap: 6 },
  dateLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  subChips: { marginTop: 10 },
  hint: { color: colors.textMuted, fontSize: 13 },
  error: { color: colors.danger, fontSize: 13, fontWeight: '600', lineHeight: 19, marginTop: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingHorizontal: 18, paddingTop: 14 },
  button: { paddingVertical: 11, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  buttonText: { color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  buttonPrimary: { backgroundColor: colors.accentFill, borderColor: colors.accentFill },
  buttonPrimaryText: { color: colors.onAccent },
  buttonDisabled: { opacity: 0.45 },
}));

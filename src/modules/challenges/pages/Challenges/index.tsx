import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyNotice } from '@/components/empty-notice';
import { HomeBackButton } from '@/components/home-back-button';
import { ModalBackdrop } from '@/components/modal-backdrop';
import { ProgressBar } from '@/components/progress-bar';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { deleteChallenge, extendChallenge, getChallenges } from '@/modules/challenges/api/challenges';
import { ChallengeForm, ChallengeFormValues, emptyChallengeForm } from '@/modules/challenges/components/challenge-form';
import {
  addDays,
  Challenge,
  CHALLENGE_STATUS_LABELS,
  challengeStatus,
  ChallengeStatus,
  ChallengeView,
  countChallengeViews,
  daysBetween,
  validateExtension,
} from '@/modules/challenges/utils/challenges';
import { getListMemberships, getLists, ListSummary } from '@/modules/lists/api/lists';
import { getDistinctGenres } from '@/modules/movies/api/movies';
import { DateField } from '@/modules/movies/components/date-field';
import { formatViewDate, toLocalDateString } from '@/modules/movies/utils/view-date';
import { getViewRecords } from '@/modules/stats/api/stats';
import { themedStyles, useThemeColors } from '@/theme';
import { announce } from '@/utils/accessibility';
import { errorMessage, showAlert } from '@/utils/alert';

const MAX_DATE = '2099-12-31';

// En curso arriba; después lo que pide acción (vencidos) y al final lo cumplido.
const STATUS_ORDER: Record<ChallengeStatus, number> = { active: 0, expired: 1, completed: 2 };

type ChallengeProgress = { challenge: Challenge; count: number; status: ChallengeStatus };

function plural(count: number, one: string, many: string) {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

function statusDetail({ challenge, count, status }: ChallengeProgress, today: string): string {
  if (status === 'completed') return '¡Meta cumplida! 🎉';
  const missing = challenge.targetCount - count;
  if (status === 'expired') {
    return `Venció el ${formatViewDate(challenge.endsOn)} · faltaron ${plural(missing, 'película', 'películas')}`;
  }
  if (today < challenge.startsOn) return `Empieza en ${plural(daysBetween(today, challenge.startsOn), 'día', 'días')}`;
  const daysLeft = daysBetween(today, challenge.endsOn);
  const timeLeft = daysLeft === 0 ? 'Último día' : `Quedan ${plural(daysLeft, 'día', 'días')}`;
  return `${timeLeft} · faltan ${plural(missing, 'película', 'películas')}`;
}

function ChallengeCard({
  progress,
  today,
  filterLabel,
  onExtend,
  onCreateAnother,
  onDelete,
}: {
  progress: ChallengeProgress;
  today: string;
  filterLabel: string;
  onExtend: () => void;
  onCreateAnother: () => void;
  onDelete: () => void;
}) {
  const { challenge, count, status } = progress;
  const styles = useStyles();
  const statusColors = useThemeColors().status[status];
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text accessibilityRole="header" style={styles.cardTitle}>
          {challenge.title}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: statusColors.background, borderColor: statusColors.border }]}>
          <Text style={[styles.statusText, { color: statusColors.text }]}>{CHALLENGE_STATUS_LABELS[status]}</Text>
        </View>
      </View>
      <Text style={styles.cardMeta}>
        {formatViewDate(challenge.startsOn)} – {formatViewDate(challenge.endsOn)} · {filterLabel}
      </Text>

      <View style={styles.cardProgress}>
        <ProgressBar done={count} total={challenge.targetCount} label="Vistas" />
      </View>
      <Text style={styles.cardDetail}>{statusDetail(progress, today)}</Text>

      <View style={styles.cardActions}>
        {status === 'expired' && (
          <>
            <Pressable accessibilityRole="button" onPress={onExtend} style={[styles.actionButton, styles.actionPrimary]}>
              <Text style={[styles.actionText, styles.actionPrimaryText]}>Ampliar plazo</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onCreateAnother} style={styles.actionButton}>
              <Text style={styles.actionText}>Crear otro</Text>
            </Pressable>
          </>
        )}
        <View style={styles.actionSpacer} />
        {confirmingDelete ? (
          <View style={styles.confirmRow}>
            <Text style={styles.confirmText}>¿Eliminar?</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="No, conservar el reto"
              onPress={() => setConfirmingDelete(false)}
              hitSlop={8}>
              <Text style={styles.linkText}>No</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Sí, eliminar el reto" onPress={onDelete} hitSlop={8}>
              <Text style={[styles.linkText, styles.dangerText]}>Sí</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Eliminar el reto ${challenge.title}`}
            onPress={() => setConfirmingDelete(true)}
            hitSlop={8}>
            <Text style={styles.linkText}>Eliminar</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function Challenges() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session?.user.id;
  const styles = useStyles();
  const colors = useThemeColors();
  const today = toLocalDateString(new Date());

  const [loading, setLoading] = useState(true);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [views, setViews] = useState<ChallengeView[]>([]);
  const [memberships, setMemberships] = useState<Map<number, number[]>>(new Map());
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [genres, setGenres] = useState<string[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<ChallengeFormValues>(emptyChallengeForm);
  const [extending, setExtending] = useState<Challenge | null>(null);
  const [newEndsOn, setNewEndsOn] = useState(today);
  const [extendError, setExtendError] = useState<string | null>(null);
  const [savingExtension, setSavingExtension] = useState(false);

  const load = useCallback(
    async (isActive: () => boolean) => {
      if (!userId) return;
      const [challengeData, membershipData, listData, genreData] = await Promise.all([
        getChallenges(userId),
        getListMemberships(),
        getLists(userId),
        getDistinctGenres(userId),
      ]);
      // Una sola consulta de vistas cubre las fechas de todos los retos.
      const from = challengeData.reduce((min, c) => (c.startsOn < min ? c.startsOn : min), MAX_DATE);
      const to = challengeData.reduce((max, c) => (c.endsOn > max ? c.endsOn : max), '');
      const viewData = challengeData.length > 0 ? await getViewRecords(userId, { from, to }) : [];
      if (!isActive()) return;
      setChallenges(challengeData);
      setMemberships(membershipData);
      setLists(listData);
      setGenres(genreData);
      setViews(viewData);
    },
    [userId]
  );

  function reload() {
    load(() => true).catch((err) =>
      showAlert('No se pudieron cargar tus retos', errorMessage(err))
    );
  }

  // Se recarga al volver: pudo registrarse una vista en la ficha.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(() => active)
        .catch((err) => showAlert('No se pudieron cargar tus retos', errorMessage(err)))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, [load])
  );

  const progress: ChallengeProgress[] = challenges
    .map((challenge) => {
      const count = countChallengeViews(challenge, views, memberships);
      return { challenge, count, status: challengeStatus(challenge, count, today) };
    })
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);

  function filterLabel(challenge: Challenge): string {
    const { genre, list_id: listId } = challenge.filter;
    if (genre != null) return `Solo ${genre}`;
    if (listId != null) {
      const list = lists.find((item) => item.id === listId);
      return list ? `Lista ${list.name}` : 'Lista eliminada';
    }
    return 'Todas las películas';
  }

  function openNewChallenge() {
    setFormInitial(emptyChallengeForm());
    setFormOpen(true);
  }

  // Mismo reto, con un plazo igual de largo que empieza hoy.
  function openAnother(challenge: Challenge) {
    setFormInitial({
      title: challenge.title,
      target: String(challenge.targetCount),
      startsOn: today,
      endsOn: addDays(today, daysBetween(challenge.startsOn, challenge.endsOn)),
      filter: challenge.filter,
    });
    setFormOpen(true);
  }

  function openExtend(challenge: Challenge) {
    setExtending(challenge);
    setNewEndsOn(addDays(today > challenge.endsOn ? today : challenge.endsOn, 7));
    setExtendError(null);
  }

  async function handleExtend() {
    if (!extending) return;
    const message = validateExtension(extending, newEndsOn, today);
    if (message) {
      setExtendError(message);
      return;
    }
    setSavingExtension(true);
    const { error } = await extendChallenge(extending.id, newEndsOn);
    setSavingExtension(false);
    if (error) {
      setExtendError(`No se pudo ampliar el plazo: ${error.message}`);
      return;
    }
    setExtending(null);
    announce('Plazo ampliado');
    reload();
  }

  async function handleDelete(challengeId: number) {
    const { error } = await deleteChallenge(challengeId);
    if (error) {
      showAlert('No se pudo eliminar el reto', error.message);
      return;
    }
    setChallenges((current) => current.filter((item) => item.id !== challengeId));
    announce('Reto eliminado');
  }

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator accessibilityLabel="Cargando tus retos" color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <HomeBackButton />
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={styles.title}>
            Retos
          </Text>
          <Text style={styles.count}>{plural(challenges.length, 'reto', 'retos')}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Crear reto" onPress={openNewChallenge} style={styles.newButton}>
          <Text style={styles.newButtonText}>+ Nuevo</Text>
        </Pressable>
      </View>

      <FlatList
        data={progress}
        keyExtractor={(item) => String(item.challenge.id)}
        renderItem={({ item }) => (
          <ChallengeCard
            progress={item}
            today={today}
            filterLabel={filterLabel(item.challenge)}
            onExtend={() => openExtend(item.challenge)}
            onCreateAnother={() => openAnother(item.challenge)}
            onDelete={() => handleDelete(item.challenge.id)}
          />
        )}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 40 }]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <EmptyNotice
            title="Todavía no tienes retos"
            copy="Ponte una meta, como “5 películas en octubre”, y sigue tu avance con cada vista que registres."
            actionLabel="Crear reto"
            onAction={openNewChallenge}
          />
        }
      />

      {userId && formOpen && (
        <ChallengeForm
          userId={userId}
          initial={formInitial}
          genres={genres}
          lists={lists}
          onClose={() => setFormOpen(false)}
          onCreated={() => {
            setFormOpen(false);
            reload();
          }}
        />
      )}

      <Modal
        transparent
        statusBarTranslucent
        animationType="fade"
        visible={extending != null}
        onRequestClose={() => {
          if (!savingExtension) setExtending(null);
        }}>
        <ModalBackdrop disabled={savingExtension} onPress={() => setExtending(null)} />
        {extending && (
          <View style={[styles.dialog, { top: insets.top + 110 }]}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              Ampliar plazo
            </Text>
            <Text style={styles.dialogCopy}>
              “{extending.title}” terminaba el {formatViewDate(extending.endsOn)}. Elige la nueva fecha de término.
            </Text>
            <View style={styles.dialogField}>
              <DateField
                label="Nuevo término del reto"
                value={newEndsOn}
                max={MAX_DATE}
                onChange={(value) => {
                  setNewEndsOn(value);
                  setExtendError(null);
                }}
              />
            </View>
            {extendError && (
              <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.errorText}>
                {extendError}
              </Text>
            )}
            <View style={styles.dialogActions}>
              <Pressable
                accessibilityRole="button"
                disabled={savingExtension}
                onPress={() => setExtending(null)}
                style={styles.dialogButton}>
                <Text style={styles.dialogButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={savingExtension}
                onPress={handleExtend}
                style={[styles.dialogButton, styles.dialogButtonPrimary]}>
                <Text style={[styles.dialogButtonText, styles.dialogButtonPrimaryText]}>
                  {savingExtension ? 'Guardando…' : 'Ampliar'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.background },
  loadingScreen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 21, fontWeight: '800' },
  count: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  newButton: { height: 38, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.accentFill, alignItems: 'center', justifyContent: 'center' },
  newButtonText: { color: colors.onAccent, fontSize: 13, fontWeight: '800' },
  listContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 4 },
  separator: { height: 14 },
  card: { padding: 16, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  cardTitle: { flex: 1, color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '800' },
  statusPill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1 },
  statusText: { fontSize: 11, fontWeight: '800' },
  cardMeta: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  cardProgress: { marginTop: 14 },
  cardDetail: { color: colors.textSecondary, fontSize: 12, marginTop: 8 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  actionSpacer: { flex: 1 },
  actionButton: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  actionText: { color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  actionPrimary: { backgroundColor: colors.accentFill, borderColor: colors.accentFill },
  actionPrimaryText: { color: colors.onAccent },
  confirmRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  confirmText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  linkText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  dangerText: { color: colors.danger },
  dialog: { position: 'absolute', left: 24, right: 24, padding: 18, borderRadius: 18, backgroundColor: colors.overlay, borderWidth: 1, borderColor: colors.border },
  dialogTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  dialogCopy: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 8 },
  dialogField: { marginTop: 14 },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600', marginTop: 12 },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  dialogButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  dialogButtonText: { color: colors.textSoft, fontSize: 13, fontWeight: '700' },
  dialogButtonPrimary: { backgroundColor: colors.accentFill, borderColor: colors.accentFill },
  dialogButtonPrimaryText: { color: colors.onAccent },
}));

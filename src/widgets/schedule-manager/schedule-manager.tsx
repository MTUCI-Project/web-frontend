import { Clock, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useDailyScheduleQuery, usePlaylistsQuery, useSetDailyScheduleMutation } from '@entities/station/api/station.queries';
import type { DailyScheduleSlotInputDTO } from '@shared/api/generated/model';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { FieldShell, Input } from '@shared/ui/input/input';
import { Loader } from '@shared/ui/loader/loader';
import styles from './schedule-manager.module.scss';

const minuteToTime = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
const timeToMinute = (time: string) => {
  const [hours = '0', minutes = '0'] = time.split(':');
  return Math.min(1439, Math.max(0, Number(hours) * 60 + Number(minutes)));
};

interface DraftSlot {
  key: string;
  startTime: string;
  playlistId: string;
  label: string;
}

export const ScheduleManager = ({ stationId }: { stationId: string }) => {
  const user = useSessionStore((state) => state.user);
  const canManage = hasPermission(user, 'schedules.manage');
  const schedule = useDailyScheduleQuery(stationId, canManage);
  const playlists = usePlaylistsQuery(stationId, canManage);
  const save = useSetDailyScheduleMutation(stationId);
  const [slots, setSlots] = useState<DraftSlot[]>([]);

  useEffect(() => {
    if (schedule.data) {
      setSlots(
        [...schedule.data]
          .sort((a, b) => a.startMinute - b.startMinute)
          .map((slot) => ({
            key: slot.id,
            startTime: minuteToTime(slot.startMinute),
            playlistId: slot.playlistId,
            label: slot.label || ''
          }))
      );
    }
  }, [schedule.data]);

  const playlistOptions = useMemo(() => playlists.data ?? [], [playlists.data]);
  if (!canManage) return null;

  const updateSlot = (key: string, patch: Partial<DraftSlot>) => {
    setSlots((current) => current.map((slot) => (slot.key === key ? { ...slot, ...patch } : slot)));
  };

  const payload: DailyScheduleSlotInputDTO[] = slots
    .filter((slot) => slot.playlistId)
    .map((slot) => ({ playlistId: slot.playlistId, startMinute: timeToMinute(slot.startTime), label: slot.label || undefined }))
    .sort((a, b) => a.startMinute - b.startMinute);

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2>Расписание эфира</h2>
          <p>Назначайте плейлист на дневной слот. Время хранится в таймзоне станции.</p>
        </div>
        <div className={styles.actions}>
          <Button
            variant="secondary"
            icon={<Plus />}
            onClick={() => setSlots((current) => [...current, { key: crypto.randomUUID(), startTime: '09:00', playlistId: playlistOptions[0]?.id || '', label: '' }])}
            disabled={!playlistOptions.length}
          >
            Слот
          </Button>
          <Button icon={<Save />} onClick={() => save.mutate({ slots: payload })} disabled={save.isPending}>
            Сохранить
          </Button>
        </div>
      </div>

      {(schedule.isLoading || playlists.isLoading) && <Loader label="Загружаем расписание" />}
      {!schedule.isLoading && playlistOptions.length === 0 && <EmptyState title="Нет плейлистов" text="Сначала создайте плейлист, чтобы поставить его в эфирный слот." />}

      {!schedule.isLoading && playlistOptions.length > 0 && (
        <Card className={styles.card}>
          {slots.length === 0 ? (
            <EmptyState title="Расписание пустое" text="Добавьте первый слот и выберите плейлист для старта вещания по времени." />
          ) : (
            <div className={styles.list}>
              {slots.map((slot) => (
                <div key={slot.key} className={styles.slot}>
                  <FieldShell label="Старт">
                    <Input type="time" value={slot.startTime} onChange={(event) => updateSlot(slot.key, { startTime: event.target.value })} />
                  </FieldShell>
                  <label className={styles.selectWrap}>
                    <span>Плейлист</span>
                    <select value={slot.playlistId} onChange={(event) => updateSlot(slot.key, { playlistId: event.target.value })}>
                      {playlistOptions.map((playlist) => <option key={playlist.id} value={playlist.id}>{playlist.name}</option>)}
                    </select>
                  </label>
                  <FieldShell label="Лейбл">
                    <Input value={slot.label} placeholder="Morning / Lunch" onChange={(event) => updateSlot(slot.key, { label: event.target.value })} />
                  </FieldShell>
                  <Button variant="danger" icon={<Trash2 />} onClick={() => setSlots((current) => current.filter((item) => item.key !== slot.key))}>
                    Удалить
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Card className={styles.timeline}>
        <Clock />
        <div>
          <strong>Активных слотов: {payload.length}</strong>
          <p>{payload.length ? payload.map((slot) => minuteToTime(slot.startMinute)).join(' · ') : 'Слотов пока нет'}</p>
        </div>
      </Card>
    </section>
  );
};

import { ChevronDown, ChevronUp, Shuffle, Trash2 } from 'lucide-react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useQueueMutations, useQueueQuery } from '@entities/station/api/station.queries';
import type { PlaylistItemDTO } from '@shared/api/generated/model';
import { formatDuration } from '@shared/lib/format';
import { resolveTrackDisplay } from '@shared/lib/track-title';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Loader } from '@shared/ui/loader/loader';
import styles from './queue-manager.module.scss';

interface QueueManagerProps {
  stationId: string;
}

const move = (items: PlaylistItemDTO[], index: number, direction: -1 | 1) => {
  const next = [...items];
  const target = index + direction;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

export const QueueManager = ({ stationId }: QueueManagerProps) => {
  const user = useSessionStore((state) => state.user);
  const canRead = hasPermission(user, 'queue.read');
  const canManage = hasPermission(user, 'queue.manage');
  const queue = useQueueQuery(stationId, canRead);
  const mutations = useQueueMutations(stationId);

  if (!canRead) return null;

  const items = queue.data?.items ?? [];
  const reorderItems = (index: number, direction: -1 | 1) => mutations.reorder.mutate(move(items, index, direction).map((item) => item.id));

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2>Очередь</h2>
          <p>Редактируемый порядок active playlist станции: shuffle, remove, move up/down, add-next из библиотеки.</p>
        </div>
        {canManage && (
          <div className={styles.actions}>
            <Button variant="secondary" icon={<Shuffle />} onClick={() => mutations.shuffle.mutate()} disabled={mutations.shuffle.isPending || items.length < 2}>
              Shuffle
            </Button>
          </div>
        )}
      </div>

      {queue.error && <ErrorState error={queue.error} onRetry={() => queue.refetch()} />}
      {queue.isLoading && <Loader label="Загружаем очередь" />}
      {!queue.isLoading && items.length === 0 && <EmptyState title="Очередь пуста" text="Выберите active playlist и загрузите треки, чтобы сформировать очередь." />}

      {!queue.isLoading && items.length > 0 && (
        <Card className={styles.list}>
          {items.map((item, index) => {
            const parsed = resolveTrackDisplay(item);
            return (
              <div key={item.id} className={styles.item}>
                <span className={styles.position}>{index + 1}</span>
                <div className={styles.titleCell}>
                  <strong title={parsed.title}>{parsed.title}</strong>
                  <small>{parsed.artist}{parsed.year ? ` · ${parsed.year}` : ''}</small>
                </div>
                <span>{formatDuration(item.durationMs)}</span>
                {canManage && (
                  <div className={styles.rowActions}>
                    <button disabled={index === 0 || mutations.reorder.isPending} onClick={() => reorderItems(index, -1)} aria-label="Выше"><ChevronUp /></button>
                    <button disabled={index === items.length - 1 || mutations.reorder.isPending} onClick={() => reorderItems(index, 1)} aria-label="Ниже"><ChevronDown /></button>
                    <Button variant="danger" icon={<Trash2 />} onClick={() => mutations.remove.mutate(item.id)}>Удалить</Button>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </section>
  );
};

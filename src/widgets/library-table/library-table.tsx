import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { useMemo, useState } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useDeleteTrackMutation, useLibraryTracksQuery, useUpdateTrackMutation } from '@entities/library/api/library.queries';
import type { LibraryTrackDTO } from '@shared/api/generated/model';
import { formatBytes, formatDuration } from '@shared/lib/format';
import { resolveTrackDisplay } from '@shared/lib/track-title';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { FieldShell, Input } from '@shared/ui/input/input';
import { Loader } from '@shared/ui/loader/loader';
import styles from './library-table.module.scss';

interface LibraryTableProps {
  stationId?: string;
  compact?: boolean;
  onAddNext?: (trackId: string) => void;
}

export const LibraryTable = ({ stationId, compact, onAddNext }: LibraryTableProps) => {
  const user = useSessionStore((state) => state.user);
  const canManage = hasPermission(user, 'library.manage');
  const [query, setQuery] = useState('');
  const tracks = useLibraryTracksQuery({ stationId, q: query || undefined, limit: compact ? 8 : 50, offset: 0 });
  const updateTrack = useUpdateTrackMutation();
  const deleteTrack = useDeleteTrackMutation();
  const items = useMemo(() => tracks.data?.items ?? [], [tracks.data?.items]);

  const renameTrack = (track: LibraryTrackDTO) => {
    const parsed = resolveTrackDisplay(track);
    const title = window.prompt('Название трека', parsed.title);
    if (title === null) return;
    const artist = window.prompt('Исполнитель', parsed.artist) ?? undefined;
    updateTrack.mutate({ id: track.id, payload: { title, artist } });
  };

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2>{compact ? 'Библиотека станции' : 'Библиотека треков'}</h2>
          <p>Треки с ограничением длинных названий и авто-парсингом формата Artist - Title.</p>
        </div>
        {!compact && (
          <FieldShell label="Поиск" className={styles.search}>
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Название или артист" />
            <Search className={styles.searchIcon} />
          </FieldShell>
        )}
      </div>

      {tracks.error && <ErrorState error={tracks.error} onRetry={() => tracks.refetch()} />}
      {tracks.isLoading && <Loader label="Загружаем библиотеку" />}
      {!tracks.isLoading && items.length === 0 && <EmptyState title="Треков пока нет" text="Загрузите аудио в плейлист станции, и оно появится в общей библиотеке." />}

      {!tracks.isLoading && items.length > 0 && (
        <Card className={clsx(styles.tableCard, compact && styles.compact)}>
          <div className={styles.table}>
            <div className={styles.rowHead}>
              <span>Трек</span>
              <span>Контекст</span>
              <span>Длительность</span>
              <span className={styles.sizeHead}>Размер</span>
              <span className={styles.actionHead} />
            </div>
            {items.map((track) => {
              const parsed = resolveTrackDisplay(track);
              return (
                <div key={track.id} className={styles.row}>
                  <div className={styles.titleCell}>
                    <strong title={parsed.title}>{parsed.title}</strong>
                    <small title={parsed.artist}>{parsed.artist}{parsed.year ? ` · ${parsed.year}` : ''}</small>
                  </div>
                  <div className={styles.contextCell}>
                    <Badge tone="muted">{track.stationName}</Badge>
                    <small title={track.playlistName}>{track.playlistName}</small>
                  </div>
                  <span className={styles.meta}>{formatDuration(track.durationMs)}</span>
                  <span className={clsx(styles.meta, styles.sizeMeta)}>{formatBytes(track.sizeBytes)}</span>
                  <div className={styles.actions}>
                    {onAddNext && <Button variant="ghost" icon={<Plus />} onClick={() => onAddNext(track.id)}>Следующий</Button>}
                    {canManage && (
                      <>
                        <Button variant="ghost" icon={<Pencil />} onClick={() => renameTrack(track)}>Изменить</Button>
                        <Button variant="danger" icon={<Trash2 />} onClick={() => deleteTrack.mutate(track.id)}>Удалить</Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </section>
  );
};

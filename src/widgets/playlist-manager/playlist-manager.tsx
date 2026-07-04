import { CheckCircle2, ChevronDown, ChevronUp, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { PlaylistEditModal } from '@features/playlist-editor/ui/playlist-edit-modal';
import { useSessionStore } from '@features/auth/model/session.store';
import {
  useCreatePlaylistMutation,
  useDeletePlaylistMutation,
  usePlaylistsQuery,
  useReorderPlaylistItemsMutation,
  useSetActivePlaylistMutation,
  useUploadTrackMutation
} from '@entities/station/api/station.queries';
import type { PlaylistDTO, PlaylistItemDTO } from '@shared/api/generated/model';
import { formatDuration } from '@shared/lib/format';
import { parseTrackTitle, resolveTrackDisplay } from '@shared/lib/track-title';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ConfirmNameDialog } from '@shared/ui/confirm-name-dialog/confirm-name-dialog';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { FieldShell, Input } from '@shared/ui/input/input';
import { Loader } from '@shared/ui/loader/loader';
import styles from './playlist-manager.module.scss';

interface PlaylistManagerProps {
  stationId: string;
  activePlaylistId?: string | null;
}

interface PlaylistCardProps {
  stationId: string;
  playlist: PlaylistDTO;
  activePlaylistId?: string | null;
  canManage: boolean;
  canSetActive: boolean;
  isSetActivePending: boolean;
  onSetActive: (playlistId: string) => void;
  onEdit: (playlist: PlaylistDTO) => void;
  onUpload: (playlist: PlaylistDTO) => void;
  onDelete: (playlist: PlaylistDTO) => void;
}

const getItemTitle = (item: PlaylistItemDTO) => resolveTrackDisplay(item);

const move = (items: PlaylistItemDTO[], index: number, direction: -1 | 1) => {
  const next = [...items];
  const target = index + direction;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

const PlaylistCard = ({
  stationId,
  playlist,
  activePlaylistId,
  canManage,
  canSetActive,
  isSetActivePending,
  onSetActive,
  onEdit,
  onUpload,
  onDelete
}: PlaylistCardProps) => {
  const reorder = useReorderPlaylistItemsMutation(stationId, playlist.id);

  const reorderItems = (items: PlaylistItemDTO[], index: number, direction: -1 | 1) => {
    reorder.mutate(move(items, index, direction).map((item) => item.id));
  };

  return (
    <Card className={styles.playlist}>
      <div className={styles.playlistHeader}>
        <div className={styles.expandButton}>
          <span>{playlist.name}</span>
          <small>{playlist.description || 'Без описания'}</small>
        </div>
        {playlist.id === activePlaylistId && <Badge tone="success">active</Badge>}
      </div>

      <span className={styles.count}>{playlist.items?.length ?? 0} треков</span>

      {(canManage || canSetActive) && (
        <div className={styles.actions}>
          {canSetActive && (
            <Button
              variant="secondary"
              icon={<CheckCircle2 />}
              disabled={isSetActivePending || playlist.id === activePlaylistId}
              onClick={() => onSetActive(playlist.id)}
            >
              Active
            </Button>
          )}
          {canManage && (
            <>
              <Button variant="ghost" icon={<Pencil />} onClick={() => onEdit(playlist)}>
                Изменить
              </Button>
              <Button variant="ghost" icon={<Upload />} onClick={() => onUpload(playlist)}>
                Загрузить
              </Button>
              <Button variant="danger" icon={<Trash2 />} onClick={() => onDelete(playlist)}>
                Удалить
              </Button>
            </>
          )}
        </div>
      )}

      <div className={styles.items}>
        {(playlist.items ?? []).length === 0 && <small>В плейлисте пока нет треков.</small>}
        {playlist.items?.map((item, index, items) => {
          const parsed = getItemTitle(item);
          return (
            <div key={item.id} className={styles.item}>
              <span>{index + 1}</span>
              <div>
                <strong title={parsed.title}>{parsed.title}</strong>
                <small>
                  {parsed.artist}
                  {parsed.year ? ` · ${parsed.year}` : ''}
                </small>
              </div>
              <em>{formatDuration(item.durationMs)}</em>
              {canManage && (
                <div className={styles.itemActions}>
                  <button disabled={index === 0 || reorder.isPending} onClick={() => reorderItems(items, index, -1)}>
                    <ChevronUp />
                  </button>
                  <button disabled={index === items.length - 1 || reorder.isPending} onClick={() => reorderItems(items, index, 1)}>
                    <ChevronDown />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export const PlaylistManager = ({ stationId, activePlaylistId }: PlaylistManagerProps) => {
  const user = useSessionStore((state) => state.user);
  const canRead = hasPermission(user, 'playlists.read');
  const canManage = hasPermission(user, 'playlists.manage');
  const canSetActive = hasPermission(user, 'stations.update') && canRead;
  const playlists = usePlaylistsQuery(stationId, canRead);
  const createPlaylist = useCreatePlaylistMutation(stationId);
  const deletePlaylist = useDeletePlaylistMutation(stationId);
  const setActive = useSetActivePlaylistMutation(stationId);
  const [uploadTarget, setUploadTarget] = useState<PlaylistDTO | null>(null);
  const [editingPlaylist, setEditingPlaylist] = useState<PlaylistDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlaylistDTO | null>(null);
  const upload = useUploadTrackMutation(stationId, uploadTarget?.id ?? '');

  if (!canRead) return null;

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2>Плейлисты</h2>
          <p>Создавайте наборы треков, управляйте порядком и выбирайте active playlist для эфира.</p>
        </div>
      </div>

      {canManage && (
        <Card>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              createPlaylist.mutate(
                { name: String(form.get('name')), description: String(form.get('description') || '').trim() || undefined },
                { onSuccess: () => event.currentTarget.reset() }
              );
            }}
          >
            <FieldShell label="Название плейлиста">
              <Input name="name" required placeholder="Morning rotation" />
            </FieldShell>
            <FieldShell label="Описание">
              <Input name="description" placeholder="Необязательно" />
            </FieldShell>
            <Button icon={<Plus />} disabled={createPlaylist.isPending}>
              Создать
            </Button>
          </form>
        </Card>
      )}

      {playlists.error && <ErrorState error={playlists.error} onRetry={() => playlists.refetch()} />}
      {playlists.isLoading && <Loader label="Загружаем плейлисты" />}
      {!playlists.isLoading && (playlists.data?.length ?? 0) === 0 && (
        <EmptyState title="Плейлистов пока нет" text="Создайте первый плейлист и загрузите в него треки." />
      )}

      <div className={styles.grid}>
        {playlists.data?.map((playlist) => (
          <PlaylistCard
            key={playlist.id}
            stationId={stationId}
            playlist={playlist}
            activePlaylistId={activePlaylistId}
            canManage={canManage}
            canSetActive={canSetActive}
            isSetActivePending={setActive.isPending}
            onSetActive={(playlistId) => setActive.mutate({ playlistId, switchMode: 'immediate' })}
            onEdit={setEditingPlaylist}
            onUpload={setUploadTarget}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>

      <PlaylistEditModal playlist={editingPlaylist} stations={[]} fallbackStationId={stationId} onClose={() => setEditingPlaylist(null)} />

      <ConfirmNameDialog
        isOpen={Boolean(deleteTarget)}
        title="Удалить плейлист?"
        description="Плейлист будет удален из станции. Для подтверждения введите его название."
        confirmationName={deleteTarget?.name ?? ''}
        isPending={deletePlaylist.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deletePlaylist.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
      />

      {uploadTarget && (
        <Card>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const file = form.get('file');
              if (!(file instanceof File)) return;
              const parsed = parseTrackTitle(file.name);
              upload.mutate(
                {
                  file,
                  title: String(form.get('title') || '').trim() || parsed.title,
                  artist: String(form.get('artist') || '').trim() || parsed.artist
                },
                { onSuccess: () => setUploadTarget(null) }
              );
            }}
          >
            <FieldShell label={`Аудио для ${uploadTarget.name}`}>
              <Input name="file" required type="file" accept="audio/*" />
            </FieldShell>
            <FieldShell label="Название">
              <Input name="title" placeholder="Если пусто — попробуем распарсить имя файла" />
            </FieldShell>
            <FieldShell label="Исполнитель">
              <Input name="artist" placeholder="Если пусто — попробуем распарсить имя файла" />
            </FieldShell>
            <Button icon={<Upload />} disabled={upload.isPending}>
              Загрузить
            </Button>
          </form>
        </Card>
      )}
    </section>
  );
};

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Save, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useRemovePlaylistTrackMutation,
  useReorderPlaylistItemsMutation,
  useUpdatePlaylistMutation,
  useUploadTrackMutation
} from '@entities/station/api/station.queries';
import type { PlaylistDTO, PlaylistItemDTO, StationDTO } from '@shared/api/generated/model';
import { formatDuration } from '@shared/lib/format';
import { parseTrackTitle, resolveTrackDisplay } from '@shared/lib/track-title';
import { Button } from '@shared/ui/button/button';
import { FieldShell, Input, Textarea } from '@shared/ui/input/input';
import styles from './playlist-edit-modal.module.scss';

interface PlaylistEditModalProps {
  playlist: PlaylistDTO | null;
  stations: StationDTO[];
  fallbackStationId?: string;
  onClose: () => void;
}

const move = (items: PlaylistItemDTO[], index: number, direction: -1 | 1) => {
  const next = [...items];
  const target = index + direction;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

export const PlaylistEditModal = ({ playlist, stations, fallbackStationId, onClose }: PlaylistEditModalProps) => {
  const primaryStation = stations[0];
  const stationId = primaryStation?.id || fallbackStationId || playlist?.stationId || '';
  const updatePlaylist = useUpdatePlaylistMutation(stationId);
  const upload = useUploadTrackMutation(stationId, playlist?.id ?? '');
  const removeTrack = useRemovePlaylistTrackMutation(stationId);
  const reorder = useReorderPlaylistItemsMutation(stationId, playlist?.id ?? '');
  const [fileName, setFileName] = useState('');
  const stationNames = useMemo(() => stations.map((station) => station.name).join(', '), [stations]);

  useEffect(() => {
    if (!playlist) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [playlist, onClose]);

  const reorderItems = (items: PlaylistItemDTO[], index: number, direction: -1 | 1) => {
    reorder.mutate(move(items, index, direction).map((item) => item.id));
  };

  return (
    <AnimatePresence>
      {playlist && (
        <motion.div
          className={styles.backdrop}
          role="presentation"
          onMouseDown={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <motion.aside
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-label="Редактирование плейлиста"
            onMouseDown={(event) => event.stopPropagation()}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <header className={styles.header}>
              <div>
                <span>Playlist editor</span>
                <h2>{playlist.name}</h2>
                <p>{stationNames || 'Станция не определена'}</p>
              </div>
              <button className={styles.close} type="button" onClick={onClose} aria-label="Закрыть"><X /></button>
            </header>

            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                updatePlaylist.mutate({
                  playlistId: playlist.id,
                  payload: {
                    name: String(form.get('name') || playlist.name),
                    description: String(form.get('description') || '').trim() || undefined
                  }
                });
              }}
            >
              <FieldShell label="Название"><Input name="name" defaultValue={playlist.name} required /></FieldShell>
              <FieldShell label="Описание"><Textarea name="description" defaultValue={playlist.description || ''} rows={3} /></FieldShell>
              <Button icon={<Save />} disabled={updatePlaylist.isPending}>Сохранить</Button>
            </form>

            <section className={styles.block}>
              <div className={styles.blockHeader}>
                <h3>Треки</h3>
                <span>{playlist.items?.length ?? 0} шт.</span>
              </div>
              <div className={styles.items}>
                {(playlist.items ?? []).length === 0 && <p className={styles.empty}>В плейлисте пока нет треков.</p>}
                {playlist.items?.map((item, index, items) => {
                  const parsed = resolveTrackDisplay(item);
                  return (
                    <div key={item.id} className={styles.item}>
                      <span>{index + 1}</span>
                      <div>
                        <strong title={parsed.title}>{parsed.title}</strong>
                        <small>{parsed.artist}{parsed.year ? ` · ${parsed.year}` : ''}</small>
                      </div>
                      <em>{formatDuration(item.durationMs)}</em>
                      <div className={styles.itemActions}>
                        <button type="button" disabled={index === 0 || reorder.isPending} onClick={() => reorderItems(items, index, -1)} aria-label="Выше"><ChevronUp /></button>
                        <button type="button" disabled={index === items.length - 1 || reorder.isPending} onClick={() => reorderItems(items, index, 1)} aria-label="Ниже"><ChevronDown /></button>
                        <button type="button" disabled={removeTrack.isPending} onClick={() => removeTrack.mutate(item.id)} aria-label="Удалить"><Trash2 /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <form
              className={styles.upload}
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const file = form.get('file');
                if (!(file instanceof File) || !file.size) return;
                const parsed = parseTrackTitle(file.name);
                upload.mutate(
                  {
                    file,
                    title: String(form.get('title') || '').trim() || parsed.title,
                    artist: String(form.get('artist') || '').trim() || parsed.artist
                  },
                  { onSuccess: () => {
                    event.currentTarget.reset();
                    setFileName('');
                  } }
                );
              }}
            >
              <div className={styles.blockHeader}>
                <h3>Добавить трек</h3>
                <span>через upload</span>
              </div>
              <p className={styles.note}>Backend сейчас умеет добавлять трек в плейлист через загрузку файла. Добавление уже существующего library item в произвольный плейлист в API не найдено.</p>
              <label className={styles.fileButton}>
                <Upload />
                <span>{fileName || 'Выбрать аудиофайл'}</span>
                <input name="file" required type="file" accept="audio/*" onChange={(event) => setFileName(event.currentTarget.files?.[0]?.name || '')} />
              </label>
              <div className={styles.uploadGrid}>
                <FieldShell label="Название"><Input name="title" placeholder="Если пусто — парсим имя файла" /></FieldShell>
                <FieldShell label="Исполнитель"><Input name="artist" placeholder="Если пусто — парсим имя файла" /></FieldShell>
              </div>
              <Button icon={<Upload />} disabled={upload.isPending}>Загрузить в плейлист</Button>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

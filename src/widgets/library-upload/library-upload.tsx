import { Upload } from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { hasPermissions } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { usePlaylistsQuery, useStationsQuery, useUploadTrackMutation } from '@entities/station/api/station.queries';
import { parseTrackTitle } from '@shared/lib/track-title';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { FieldShell, Input } from '@shared/ui/input/input';
import styles from './library-upload.module.scss';

const getAudioFiles = (files?: FileList | null) => Array.from(files ?? []).filter((file) => file.type.startsWith('audio/'));

export const LibraryUpload = () => {
  const user = useSessionStore((state) => state.user);
  const canUpload = hasPermissions(user, ['stations.read', 'playlists.read']) && hasPermissions(user, ['playlists.manage', 'library.manage'], true);
  const stations = useStationsQuery(canUpload);
  const [stationId, setStationId] = useState('');
  const playlists = usePlaylistsQuery(stationId, canUpload && Boolean(stationId));
  const [playlistId, setPlaylistId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const upload = useUploadTrackMutation(stationId, playlistId);

  const stationItems = useMemo(() => stations.data ?? [], [stations.data]);
  const playlistItems = useMemo(() => playlists.data ?? [], [playlists.data]);

  useEffect(() => {
    if (!stationId && stationItems[0]) setStationId(stationItems[0].id);
  }, [stationId, stationItems]);

  useEffect(() => {
    if (!playlistItems.some((playlist) => playlist.id === playlistId)) {
      setPlaylistId(playlistItems[0]?.id ?? '');
    }
  }, [playlistId, playlistItems]);

  const uploadFile = useCallback(async (file: File, title?: string, artist?: string) => {
    if (!stationId || !playlistId) return;
    const parsed = parseTrackTitle(file.name);
    await upload.mutateAsync({ file, title: title?.trim() || parsed.title, artist: artist?.trim() || parsed.artist });
  }, [playlistId, stationId, upload]);

  const uploadDroppedFiles = useCallback(async (files: File[]) => {
    if (!canUpload || !playlistId || files.length === 0) return;
    toast.info(files.length === 1 ? 'Загружаем трек' : `Загружаем треки: ${files.length}`);
    for (const file of files) await uploadFile(file);
  }, [canUpload, playlistId, uploadFile]);

  useEffect(() => {
    const onDragOver = (event: globalThis.DragEvent) => {
      if (!canUpload || !playlistId || getAudioFiles(event.dataTransfer?.files).length === 0) return;
      event.preventDefault();
    };
    const onDrop = (event: globalThis.DragEvent) => {
      const files = getAudioFiles(event.dataTransfer?.files);
      if (!canUpload || !playlistId || files.length === 0) return;
      event.preventDefault();
      void uploadDroppedFiles(files);
    };

    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [canUpload, playlistId, uploadDroppedFiles]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile || !stationId || !playlistId) return;
    const form = new FormData(event.currentTarget);
    const parsed = parseTrackTitle(selectedFile.name);
    upload.mutate(
      {
        file: selectedFile,
        title: String(form.get('title') || '').trim() || parsed.title,
        artist: String(form.get('artist') || '').trim() || parsed.artist
      },
      {
        onSuccess: () => {
          event.currentTarget.reset();
          setSelectedFile(null);
          if (fileRef.current) fileRef.current.value = '';
        }
      }
    );
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(getAudioFiles(event.currentTarget.files)[0] ?? null);
  };

  if (!canUpload) {
    return (
      <Card className={styles.card}>
        <h2>Загрузка треков</h2>
        <p>Для загрузки нужен доступ к управлению плейлистами. Сейчас можно только просматривать библиотеку.</p>
      </Card>
    );
  }

  return (
    <Card className={styles.card}>
      <div className={styles.header}>
        <div>
          <h2>Загрузка треков</h2>
          <p>Прямого library-upload endpoint нет: трек загружается в выбранный плейлист и появляется в общей библиотеке. Drag&drop аудиофайла по странице тоже поддерживается.</p>
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.selectWrap}>
          <span>Станция</span>
          <select value={stationId} onChange={(event) => setStationId(event.target.value)} disabled={stations.isLoading || stationItems.length === 0}>
            {stationItems.length === 0 && <option value="">Сначала создайте станцию</option>}
            {stationItems.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
          </select>
        </label>
        <label className={styles.selectWrap}>
          <span>Плейлист</span>
          <select value={playlistId} onChange={(event) => setPlaylistId(event.target.value)} disabled={!stationId || playlists.isLoading || playlistItems.length === 0}>
            {playlistItems.length === 0 && <option value="">Сначала создайте плейлист</option>}
            {playlistItems.map((playlist) => <option key={playlist.id} value={playlist.id}>{playlist.name}</option>)}
          </select>
        </label>
        <FieldShell label="Аудио">
          <input ref={fileRef} className={styles.fileInput} name="file" required type="file" accept="audio/*" disabled={!playlistId} onChange={handleFileChange} />
          <button className={styles.fileButton} type="button" onClick={() => fileRef.current?.click()} disabled={!playlistId}>
            <Upload />
            <span>{selectedFile?.name || 'Выбрать аудиофайл'}</span>
          </button>
        </FieldShell>
        <FieldShell label="Название"><Input name="title" placeholder="Авто из имени файла" disabled={!playlistId} /></FieldShell>
        <FieldShell label="Исполнитель"><Input name="artist" placeholder="Авто из имени файла" disabled={!playlistId} /></FieldShell>
        <Button icon={<Upload />} disabled={!playlistId || !selectedFile || upload.isPending}>Загрузить</Button>
      </form>
    </Card>
  );
};

import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { PlaylistEditModal } from '@features/playlist-editor/ui/playlist-edit-modal';
import { useAllStationPlaylistsQuery, useCreatePlaylistMutation, useDeletePlaylistMutation, useStationsQuery } from '@entities/station/api/station.queries';
import type { PlaylistDTO, StationDTO } from '@shared/api/generated/model';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ConfirmNameDialog } from '@shared/ui/confirm-name-dialog/confirm-name-dialog';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { FieldShell, Input } from '@shared/ui/input/input';
import { Loader } from '@shared/ui/loader/loader';
import styles from './playlists-page.module.scss';

type PlaylistEntry = {
  playlist: PlaylistDTO;
  stations: StationDTO[];
};

interface PlaylistPageCardProps {
  entry: PlaylistEntry;
  canManage: boolean;
  onEdit: (entry: PlaylistEntry) => void;
}

const buildPlaylistEntries = (stations: StationDTO[] = [], playlistQueries: ReturnType<typeof useAllStationPlaylistsQuery>) => {
  const byId = new Map<string, PlaylistEntry>();

  playlistQueries.forEach((query, index) => {
    const station = stations[index];
    query.data?.forEach((playlist) => {
      const current = byId.get(playlist.id);
      if (!current) {
        byId.set(playlist.id, { playlist, stations: station ? [station] : [] });
        return;
      }
      if ((playlist.items?.length ?? 0) > (current.playlist.items?.length ?? 0)) current.playlist = playlist;
      if (station && !current.stations.some((item) => item.id === station.id)) current.stations.push(station);
    });
  });

  return Array.from(byId.values()).sort((left, right) => left.playlist.name.localeCompare(right.playlist.name));
};

const PlaylistPageCard = ({ entry, canManage, onEdit }: PlaylistPageCardProps) => {
  const { playlist, stations: entryStations } = entry;
  const deletePlaylist = useDeletePlaylistMutation(entryStations[0]?.id || playlist.stationId || '');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <>
      <Card className={styles.card}>
        <div>
          <h2>{playlist.name}</h2>
          <p>{playlist.description || 'Без описания'}</p>
        </div>
        <div className={styles.meta}>
          <span>{playlist.items?.length ?? 0} треков</span>
          {entryStations.map((station) => <Badge key={station.id} tone="muted">{station.name}</Badge>)}
        </div>
        {canManage && (
          <div className={styles.actions}>
            <Button variant="ghost" icon={<Pencil />} onClick={() => onEdit(entry)}>Редактировать</Button>
            <Button variant="danger" icon={<Trash2 />} onClick={() => setIsConfirmOpen(true)} disabled={deletePlaylist.isPending}>Удалить</Button>
          </div>
        )}
      </Card>

      <ConfirmNameDialog
        isOpen={isConfirmOpen}
        title="Удалить плейлист?"
        description="Плейлист может использоваться несколькими станциями. Для подтверждения введите его название."
        confirmationName={playlist.name}
        isPending={deletePlaylist.isPending}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => deletePlaylist.mutate(playlist.id, { onSuccess: () => setIsConfirmOpen(false) })}
      />
    </>
  );
};

export const PlaylistsPage = () => {
  const user = useSessionStore((state) => state.user);
  const canManage = hasPermission(user, 'playlists.manage');
  const stations = useStationsQuery();
  const stationIds = useMemo(() => (stations.data ?? []).map((station) => station.id), [stations.data]);
  const playlistQueries = useAllStationPlaylistsQuery(stationIds, Boolean(stationIds.length));
  const [createStationId, setCreateStationId] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<PlaylistEntry | null>(null);
  const selectedStation = stations.data?.find((station) => station.id === createStationId) ?? stations.data?.[0];
  const createPlaylist = useCreatePlaylistMutation(selectedStation?.id || '');

  const allPlaylists = useMemo(() => buildPlaylistEntries(stations.data, playlistQueries), [stations.data, playlistQueries]);
  const filteredPlaylists = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return allPlaylists;
    return allPlaylists.filter(({ playlist, stations: entryStations }) => {
      const names = entryStations.map((station) => station.name).join(' ').toLowerCase();
      return playlist.name.toLowerCase().includes(value) || names.includes(value);
    });
  }, [allPlaylists, search]);

  const isLoading = stations.isLoading || playlistQueries.some((query) => query.isLoading);
  const firstError = stations.error || playlistQueries.find((query) => query.error)?.error;

  return (
    <div className="page">
      <h1 className="page-title">Плейлисты</h1>
      <p className="page-subtitle">Плейлисты общие: один плейлист может использоваться разными станциями. Поиск работает по названию плейлиста и станции.</p>

      {firstError && <ErrorState error={firstError} onRetry={() => stations.refetch()} />}
      {isLoading && <Loader label="Загружаем плейлисты" />}

      {!isLoading && canManage && selectedStation && (
        <Card className={styles.createCard}>
          <form
            className={styles.createForm}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              createPlaylist.mutate(
                { name: String(form.get('name')), description: String(form.get('description') || '').trim() || undefined },
                { onSuccess: () => event.currentTarget.reset() }
              );
            }}
          >
            <label className={styles.selectWrap}>
              <span>Создать для станции</span>
              <select value={selectedStation.id} onChange={(event) => setCreateStationId(event.target.value)}>
                {(stations.data ?? []).map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
              </select>
            </label>
            <FieldShell label="Название"><Input name="name" required placeholder="Afternoon rotation" /></FieldShell>
            <FieldShell label="Описание"><Input name="description" placeholder="Необязательно" /></FieldShell>
            <Button icon={<Plus />} disabled={createPlaylist.isPending}>Создать</Button>
          </form>
        </Card>
      )}

      {!isLoading && allPlaylists.length > 0 && (
        <Card className={styles.toolbar}>
          <Search />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск по плейлисту или станции" />
        </Card>
      )}

      {!isLoading && !allPlaylists.length && <EmptyState title="Плейлистов пока нет" text="Создайте плейлист на любой станции, и он появится в общем разделе." />}
      {!isLoading && allPlaylists.length > 0 && !filteredPlaylists.length && <EmptyState title="Ничего не найдено" text="Проверьте название станции или плейлиста." />}

      {!isLoading && filteredPlaylists.length > 0 && (
        <section className={styles.grid}>
          {filteredPlaylists.map((entry) => <PlaylistPageCard key={entry.playlist.id} entry={entry} canManage={canManage} onEdit={setEditing} />)}
        </section>
      )}

      <PlaylistEditModal playlist={editing?.playlist ?? null} stations={editing?.stations ?? []} onClose={() => setEditing(null)} />
    </div>
  );
};

import { Navigate, useParams } from 'react-router-dom';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useQueueMutations, useStationDashboardQuery } from '@entities/station/api/station.queries';
import { AnnouncementsPreview } from '@widgets/announcements-preview/announcements-preview';
import { LibraryTable } from '@widgets/library-table/library-table';
import { PlaylistManager } from '@widgets/playlist-manager/playlist-manager';
import { QueueManager } from '@widgets/queue-manager/queue-manager';
import { RuntimePanel } from '@widgets/runtime-panel/runtime-panel';
import { ScheduleManager } from '@widgets/schedule-manager/schedule-manager';
import { StationSettings } from '@widgets/station-settings/station-settings';
import { StreamLinks } from '@widgets/stream-links/stream-links';
import { Badge } from '@shared/ui/badge/badge';
import { Card } from '@shared/ui/card/card';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Loader } from '@shared/ui/loader/loader';
import styles from './station-details-page.module.scss';

export const StationDetailsPage = () => {
  const { stationId } = useParams();
  const user = useSessionStore((state) => state.user);
  const dashboard = useStationDashboardQuery(stationId);
  const canManageQueue = hasPermission(user, 'queue.manage');
  const queueMutations = useQueueMutations(stationId ?? '');

  if (!stationId) return <Navigate to="/stations" replace />;
  if (dashboard.isLoading) return <Loader fullScreen label="Загружаем станцию" />;
  if (dashboard.error) return <div className="page"><ErrorState error={dashboard.error} onRetry={() => dashboard.refetch()} /></div>;
  if (!dashboard.data) return <Navigate to="/404" replace />;

  const { station, runtime, stats, activePlaylist } = dashboard.data;

  return (
    <div className="page">
      <header className={styles.header}>
        <div>
          <div className={styles.badges}>
            <Badge tone={station.desiredState === 'on_air' ? 'success' : 'muted'}>{station.desiredState}</Badge>
            <Badge tone={station.isPublic ? 'accent' : 'muted'}>{station.isPublic ? 'public' : 'private'}</Badge>
          </div>
          <h1 className="page-title">{station.name}</h1>
          <p className="page-subtitle">{station.description || station.genre || `/${station.slug}`}</p>
        </div>
      </header>

      <section className={styles.topGrid}>
        {hasPermission(user, 'runtime.read') && <RuntimePanel stationId={stationId} streamUrl={runtime.streamUrl || station.streamUrl} initialRuntime={runtime} />}
        <Card className={styles.stats}>
          <h2>Сводка</h2>
          <dl>
            <div><dt>Плейлистов</dt><dd>{stats.playlistsCount}</dd></div>
            <div><dt>Треков</dt><dd>{stats.tracksCount}</dd></div>
            <div><dt>Объявлений</dt><dd>{stats.announcementsCount}</dd></div>
          </dl>
          <p>Активный плейлист: {activePlaylist?.name || 'не выбран'}</p>
        </Card>
      </section>

      <div className={styles.stack}>
        <StreamLinks slug={station.slug} streamUrl={runtime.streamUrl || station.streamUrl} />
        <StationSettings station={station} />
        <PlaylistManager stationId={stationId} activePlaylistId={station.activePlaylistId} />
        <ScheduleManager stationId={stationId} />
        <QueueManager stationId={stationId} />
        {hasPermission(user, 'library.read') && (
          <LibraryTable stationId={stationId} compact onAddNext={canManageQueue ? (trackId) => queueMutations.addNext.mutate(trackId) : undefined} />
        )}
        {hasPermission(user, 'announcements.manage') && <AnnouncementsPreview stationName={station.name} />}
      </div>
    </div>
  );
};

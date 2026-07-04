import { Pencil, Play, SkipForward, Square, Trash2 } from 'lucide-react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useAdminStationActions, useAdminStationsQuery } from '@entities/admin/api/admin.queries';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Loader } from '@shared/ui/loader/loader';
import styles from './admin-panels.module.scss';

export const AdminStationsPanel = () => {
  const user = useSessionStore((state) => state.user);
  const canManage = hasPermission(user, 'stations.manage_all');
  const stations = useAdminStationsQuery(true, { limit: 50, includeDeleted: true });
  const actions = useAdminStationActions();

  if (stations.isLoading) return <Loader label="Загружаем станции" />;
  if (stations.error) return <ErrorState error={stations.error} onRetry={() => stations.refetch()} />;

  return (
    <Card className={styles.tableCard}>
      <div className={styles.stationHeader}><span>Станция</span><span>Owner</span><span>Эфир</span><span>Действия</span></div>
      {(stations.data ?? []).map((station) => (
        <div key={station.id} className={styles.stationRow}>
          <div className={styles.titleCell}>
            <strong>{station.name}</strong>
            <small>/{station.slug}</small>
          </div>
          <div className={styles.titleCell}>
            <strong>{station.owner?.email || station.ownerId}</strong>
            <small>{station.owner?.displayName || '—'}</small>
          </div>
          <div className={styles.badges}>
            <Badge tone={station.desiredState === 'on_air' ? 'success' : 'muted'}>{station.desiredState}</Badge>
            <Badge tone={station.isPublic ? 'accent' : 'muted'}>{station.isPublic ? 'public' : 'private'}</Badge>
          </div>
          {canManage ? (
            <div className={styles.actions}>
              <Button variant="ghost" icon={<Play />} onClick={() => actions.start.mutate(station.id)}>Start</Button>
              <Button variant="ghost" icon={<Square />} onClick={() => actions.stop.mutate(station.id)}>Stop</Button>
              <Button variant="ghost" icon={<SkipForward />} onClick={() => actions.skip.mutate(station.id)}>Skip</Button>
              <Button variant="secondary" icon={<Pencil />} onClick={() => {
                const name = window.prompt('Название станции', station.name);
                if (name) actions.update.mutate({ stationId: station.id, payload: { name } });
              }}>Rename</Button>
              <Button variant="danger" icon={<Trash2 />} onClick={() => actions.delete.mutate(station.id)}>Удалить</Button>
            </div>
          ) : <span className={styles.muted}>read-only</span>}
        </div>
      ))}
    </Card>
  );
};

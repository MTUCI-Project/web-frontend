import { useState } from 'react';
import { useAdminEngineEventsQuery } from '@entities/admin/api/admin.queries';
import { formatDate } from '@shared/lib/format';
import { Badge } from '@shared/ui/badge/badge';
import { Card } from '@shared/ui/card/card';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { FieldShell, Input } from '@shared/ui/input/input';
import { Loader } from '@shared/ui/loader/loader';
import styles from './admin-panels.module.scss';

export const AdminEventsPanel = () => {
  const [stationId, setStationId] = useState('');
  const [type, setType] = useState('');
  const events = useAdminEngineEventsQuery(true, { limit: 50, stationId: stationId || undefined, type: type || undefined });

  return (
    <div className={styles.eventsPanel}>
      <Card className={styles.filters}>
        <FieldShell label="Station ID"><Input value={stationId} onChange={(event) => setStationId(event.target.value)} placeholder="Фильтр по станции" /></FieldShell>
        <FieldShell label="Type"><Input value={type} onChange={(event) => setType(event.target.value)} placeholder="track_started" /></FieldShell>
      </Card>
      {events.error && <ErrorState error={events.error} onRetry={() => events.refetch()} />}
      {events.isLoading && <Loader label="Загружаем events" />}
      <Card className={styles.tableCard}>
        <div className={styles.eventHeader}><span>Event</span><span>Status</span><span>Station</span><span>Время</span></div>
        {(events.data ?? []).map((event) => (
          <div key={event.id} className={styles.eventRow}>
            <div className={styles.titleCell}>
              <strong>{event.type}</strong>
              <small>{event.eventId}</small>
            </div>
            <Badge tone={event.status === 'failed' ? 'danger' : event.status === 'processed' ? 'success' : 'muted'}>{event.status}</Badge>
            <small className={styles.muted}>{event.stationId || event.engineStationId || '—'}</small>
            <small className={styles.muted}>{formatDate(event.occurredAt || event.createdAt)}</small>
          </div>
        ))}
      </Card>
    </div>
  );
};

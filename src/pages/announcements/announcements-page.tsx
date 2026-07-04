import { useMemo, useState } from 'react';
import { useStationsQuery } from '@entities/station/api/station.queries';
import { AnnouncementsPreview } from '@widgets/announcements-preview/announcements-preview';
import { Card } from '@shared/ui/card/card';
import styles from './announcements-page.module.scss';

export const AnnouncementsPage = () => {
  const stations = useStationsQuery();
  const [stationId, setStationId] = useState('');
  const selected = useMemo(() => stations.data?.find((station) => station.id === stationId) ?? stations.data?.[0], [stationId, stations.data]);

  return (
    <div className="page">
      <h1 className="page-title">Объявления</h1>
      <p className="page-subtitle">Раздел под локальные TTS/audio объявления поверх музыкального потока. Пока это визуальный контракт будущей фичи.</p>
      <Card className={styles.selector}>
        <label>
          <span>Станция</span>
          <select value={selected?.id || ''} onChange={(event) => setStationId(event.target.value)}>
            {(stations.data ?? []).map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
          </select>
        </label>
      </Card>
      <AnnouncementsPreview stationName={selected?.name} />
    </div>
  );
};

import { useStationsQuery } from '@entities/station/api/station.queries';
import { StationGrid } from '@widgets/station-grid/station-grid';
import { Loader } from '@shared/ui/loader/loader';
import styles from './stations-page.module.scss';

export const StationsPage = () => {
  const stations = useStationsQuery();

  return (
    <div className="page">
      <h1 className="page-title">Станции</h1>
      <p className="page-subtitle">Создайте публичную или приватную радио-станцию, управляйте эфиром и active playlist.</p>
      <div className={styles.content}>
        {stations.isLoading ? <Loader label="Загружаем станции" /> : <StationGrid stations={stations.data ?? []} />}
      </div>
    </div>
  );
};

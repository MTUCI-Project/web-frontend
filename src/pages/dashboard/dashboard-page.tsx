import { Library, Radio, ShieldCheck, Signal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useStationsQuery } from '@entities/station/api/station.queries';
import { StationGrid } from '@widgets/station-grid/station-grid';
import { Card } from '@shared/ui/card/card';
import { Loader } from '@shared/ui/loader/loader';
import styles from './dashboard-page.module.scss';

export const DashboardPage = () => {
  const user = useSessionStore((state) => state.user);
  const stations = useStationsQuery();
  const stationList = stations.data ?? [];

  const stats = [
    { label: 'Станции', value: stationList.length, icon: Radio },
    { label: 'В эфире', value: stationList.filter((station) => station.desiredState === 'on_air').length, icon: Signal },
    { label: 'Permissions', value: user?.permissions.length ?? 0, icon: ShieldCheck }
  ];

  return (
    <div className="page">
      <header className={styles.hero}>
        <div>
          <span>dashboard</span>
          <h1 className="page-title">Добро пожаловать в Oncast.</h1>
          <p className="page-subtitle">
            Управляйте станциями, плейлистами, библиотекой и эфиром. Интерфейс показывает только то,
            что разрешено текущими RBAC permissions.
          </p>
        </div>
      </header>

      <section className={styles.stats}>
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <Icon />
            <span>{label}</span>
            <strong>{value}</strong>
          </Card>
        ))}
      </section>

      <section className={styles.shortcuts}>
        {hasPermission(user, 'library.read') && (
          <Link to="/library">
            <Library />
            Открыть библиотеку
          </Link>
        )}
        {hasPermission(user, 'stations.create') && <Link to="/stations">Создать станцию</Link>}
      </section>

      {stations.isLoading ? <Loader label="Загружаем станции" /> : <StationGrid stations={stationList.slice(0, 6)} />}
    </div>
  );
};

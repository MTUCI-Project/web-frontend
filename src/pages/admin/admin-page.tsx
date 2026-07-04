import { Activity, Radio, Shield, Users } from 'lucide-react';
import { useState } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useAdminEngineEventsQuery, useAdminRolesQuery, useAdminStationsQuery, useAdminUsersQuery } from '@entities/admin/api/admin.queries';
import { AdminEventsPanel } from './ui/admin-events-panel';
import { AdminRolesPanel } from './ui/admin-roles-panel';
import { AdminStationsPanel } from './ui/admin-stations-panel';
import { AdminUsersPanel } from './ui/admin-users-panel';
import { Card } from '@shared/ui/card/card';
import styles from './admin-page.module.scss';

type AdminTab = 'users' | 'stations' | 'roles' | 'events';

export const AdminPage = () => {
  const user = useSessionStore((state) => state.user);
  const canReadUsers = hasPermission(user, 'users.read');
  const canReadStations = hasPermission(user, 'stations.read_all');
  const canReadRoles = hasPermission(user, 'roles.read');
  const canReadEvents = hasPermission(user, 'engine_events.read_all');
  const users = useAdminUsersQuery(canReadUsers);
  const stations = useAdminStationsQuery(canReadStations);
  const roles = useAdminRolesQuery(canReadRoles);
  const events = useAdminEngineEventsQuery(canReadEvents);
  const availableTabs = [
    { id: 'users' as const, label: 'Пользователи', allowed: canReadUsers },
    { id: 'stations' as const, label: 'Станции', allowed: canReadStations },
    { id: 'roles' as const, label: 'RBAC', allowed: canReadRoles },
    { id: 'events' as const, label: 'Events', allowed: canReadEvents }
  ].filter((tab) => tab.allowed);
  const [tab, setTab] = useState<AdminTab>(availableTabs[0]?.id ?? 'users');

  const cards = [
    { title: 'Пользователи', value: users.data?.length ?? 0, icon: Users, allowed: canReadUsers },
    { title: 'Станции', value: stations.data?.length ?? 0, icon: Radio, allowed: canReadStations },
    { title: 'Роли', value: roles.data?.length ?? 0, icon: Shield, allowed: canReadRoles },
    { title: 'Engine events', value: events.data?.length ?? 0, icon: Activity, allowed: canReadEvents }
  ];

  return (
    <div className="page">
      <h1 className="page-title">Админ</h1>
      <p className="page-subtitle">Полный доступный admin API: пользователи, роли, станции, playback-операции и события radio-engine.</p>

      <section className={styles.cards}>
        {cards.filter((card) => card.allowed).map(({ title, value, icon: Icon }) => (
          <Card key={title}>
            <Icon />
            <span>{title}</span>
            <strong>{value}</strong>
          </Card>
        ))}
      </section>

      <div className={styles.tabs}>
        {availableTabs.map((item) => <button key={item.id} className={tab === item.id ? styles.active : undefined} onClick={() => setTab(item.id)}>{item.label}</button>)}
      </div>

      {tab === 'users' && canReadUsers && <AdminUsersPanel />}
      {tab === 'stations' && canReadStations && <AdminStationsPanel />}
      {tab === 'roles' && canReadRoles && <AdminRolesPanel />}
      {tab === 'events' && canReadEvents && <AdminEventsPanel />}
    </div>
  );
};

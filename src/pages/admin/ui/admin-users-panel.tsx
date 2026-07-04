import { RotateCcw, ShieldMinus, ShieldPlus, Trash2, UserCheck, UserX } from 'lucide-react';
import { useState } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useAdminRolesQuery, useAdminUserActions, useAdminUserQuery, useAdminUsersQuery } from '@entities/admin/api/admin.queries';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Loader } from '@shared/ui/loader/loader';
import styles from './admin-panels.module.scss';

export const AdminUsersPanel = () => {
  const currentUser = useSessionStore((state) => state.user);
  const canBan = hasPermission(currentUser, 'users.ban');
  const canManage = hasPermission(currentUser, 'users.manage');
  const canAssign = hasPermission(currentUser, 'roles.assign');
  const users = useAdminUsersQuery(true, { limit: 50, includeDeleted: true });
  const roles = useAdminRolesQuery(canAssign);
  const actions = useAdminUserActions();
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const selected = useAdminUserQuery(selectedId, Boolean(selectedId));

  if (users.isLoading) return <Loader label="Загружаем пользователей" />;
  if (users.error) return <ErrorState error={users.error} onRetry={() => users.refetch()} />;

  return (
    <div className={styles.split}>
      <Card className={styles.tableCard}>
        <div className={styles.tableHeader}><span>Email</span><span>Статус</span><span>Действия</span></div>
        {(users.data ?? []).map((user) => (
          <div key={user.id} className={styles.tableRow}>
            <button className={styles.linkButton} onClick={() => setSelectedId(user.id)}>{user.email}</button>
            <Badge tone={user.deletedAt ? 'danger' : user.isBanned ? 'warning' : 'success'}>
              {user.deletedAt ? 'deleted' : user.isBanned ? 'banned' : 'active'}
            </Badge>
            <div className={styles.actions}>
              {canBan && !user.isBanned && <Button variant="ghost" icon={<UserX />} onClick={() => actions.ban.mutate(user.id)}>Бан</Button>}
              {canBan && user.isBanned && <Button variant="ghost" icon={<UserCheck />} onClick={() => actions.unban.mutate(user.id)}>Разбан</Button>}
              {canManage && !user.deletedAt && <Button variant="danger" icon={<Trash2 />} onClick={() => actions.delete.mutate(user.id)}>Удалить</Button>}
              {canManage && user.deletedAt && <Button variant="secondary" icon={<RotateCcw />} onClick={() => actions.restore.mutate(user.id)}>Вернуть</Button>}
            </div>
          </div>
        ))}
      </Card>

      <Card className={styles.details}>
        <h2>Профиль и роли</h2>
        {!selectedId && <p>Выберите пользователя, чтобы увидеть роли и управлять назначениями.</p>}
        {selected.isLoading && <Loader label="Загружаем профиль" />}
        {selected.error && <ErrorState error={selected.error} onRetry={() => selected.refetch()} />}
        {selected.data && (
          <>
            <strong>{selected.data.displayName || selected.data.email}</strong>
            <small>{selected.data.id}</small>
            <div className={styles.badges}>{selected.data.assignments.map((item) => <Badge key={item.role.id} tone="accent">{item.role.key}</Badge>)}</div>
            {canAssign && (
              <div className={styles.roleActions}>
                {(roles.data ?? []).map((role) => {
                  const assigned = selected.data.assignments.some((item) => item.role.id === role.id);
                  return assigned ? (
                    <Button key={role.id} variant="danger" icon={<ShieldMinus />} onClick={() => actions.removeRole.mutate({ userId: selected.data.id, roleId: role.id })}>
                      снять {role.key}
                    </Button>
                  ) : (
                    <Button key={role.id} variant="secondary" icon={<ShieldPlus />} onClick={() => actions.assignRole.mutate({ userId: selected.data.id, payload: { roleId: role.id } })}>
                      дать {role.key}
                    </Button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};

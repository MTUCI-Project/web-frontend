import { useAdminPermissionsQuery, useAdminRolesQuery } from '@entities/admin/api/admin.queries';
import { Badge } from '@shared/ui/badge/badge';
import { Card } from '@shared/ui/card/card';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Loader } from '@shared/ui/loader/loader';
import styles from './admin-panels.module.scss';

export const AdminRolesPanel = () => {
  const roles = useAdminRolesQuery();
  const permissions = useAdminPermissionsQuery();

  if (roles.isLoading || permissions.isLoading) return <Loader label="Загружаем RBAC" />;
  if (roles.error) return <ErrorState error={roles.error} onRetry={() => roles.refetch()} />;
  if (permissions.error) return <ErrorState error={permissions.error} onRetry={() => permissions.refetch()} />;

  return (
    <div className={styles.split}>
      <Card className={styles.stackCard}>
        <h2>Роли</h2>
        {(roles.data ?? []).map((role) => (
          <div key={role.id} className={styles.roleCard}>
            <strong>{role.name}</strong>
            <small>{role.description || role.key}</small>
            <div className={styles.badges}>{role.permissions?.map((item) => <Badge key={item.permission.id} tone="muted">{item.permission.key}</Badge>)}</div>
          </div>
        ))}
      </Card>
      <Card className={styles.stackCard}>
        <h2>Permissions</h2>
        {(permissions.data ?? []).map((permission) => (
          <div key={permission.id} className={styles.permissionRow}>
            <strong>{permission.key}</strong>
            <small>{permission.description || '—'}</small>
          </div>
        ))}
      </Card>
    </div>
  );
};

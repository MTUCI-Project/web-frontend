import type { UserSelfDTO } from '@shared/api/generated/model';

export type Permission =
  | 'users.read'
  | 'users.read_deleted'
  | 'users.ban'
  | 'users.manage'
  | 'roles.read'
  | 'roles.manage'
  | 'roles.assign'
  | 'permissions.read'
  | 'stations.read'
  | 'stations.create'
  | 'stations.update'
  | 'stations.delete'
  | 'stations.playback'
  | 'stations.read_all'
  | 'stations.manage_all'
  | 'runtime.read'
  | 'playlists.read'
  | 'playlists.manage'
  | 'playlists.read_all'
  | 'playlists.manage_all'
  | 'library.read'
  | 'library.manage'
  | 'queue.read'
  | 'queue.manage'
  | 'schedules.manage'
  | 'announcements.manage'
  | 'announcements.manage_all'
  | 'engine_events.read'
  | 'engine_events.read_all';

export const hasPermission = (user: UserSelfDTO | null, permission: Permission | string) => {
  if (!user || user.isBanned) return false;
  if (user.roles.includes('admin')) return true;
  return user.permissions.includes(permission);
};

export const hasPermissions = (user: UserSelfDTO | null, permissions: Array<Permission | string>, any = false) => {
  if (!permissions.length) return true;
  const matcher = (permission: Permission | string) => hasPermission(user, permission);
  return any ? permissions.some(matcher) : permissions.every(matcher);
};

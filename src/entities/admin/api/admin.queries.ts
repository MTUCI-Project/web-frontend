import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  adminControllerAssignRole,
  adminControllerBanUser,
  adminControllerDeleteStation,
  adminControllerDeleteUser,
  adminControllerGetStation,
  adminControllerGetUser,
  adminControllerListEngineEvents,
  adminControllerListPermissions,
  adminControllerListRoles,
  adminControllerListStations,
  adminControllerListUsers,
  adminControllerRemoveRole,
  adminControllerRestoreUser,
  adminControllerSkipStation,
  adminControllerStartStation,
  adminControllerStopStation,
  adminControllerUnbanUser,
  adminControllerUpdateStation
} from '@shared/api/generated/endpoints/admin/admin';
import type {
  AdminControllerListEngineEventsParams,
  AdminControllerListStationsParams,
  AdminControllerListUsersParams,
  AssignRoleBodyDTO,
  PartialCreateStationBodyDTO
} from '@shared/api/generated/model';

export const useAdminUsersQuery = (enabled = true, params?: AdminControllerListUsersParams) =>
  useQuery({
    queryKey: ['admin-users', params],
    queryFn: ({ signal }) => adminControllerListUsers(params, undefined, signal),
    enabled
  });

export const useAdminUserQuery = (id?: string, enabled = true) =>
  useQuery({
    queryKey: ['admin-user', id],
    queryFn: ({ signal }) => adminControllerGetUser(id!, undefined, signal),
    enabled: enabled && Boolean(id)
  });

export const useAdminStationsQuery = (enabled = true, params?: AdminControllerListStationsParams) =>
  useQuery({
    queryKey: ['admin-stations', params],
    queryFn: ({ signal }) => adminControllerListStations(params, undefined, signal),
    enabled
  });

export const useAdminStationQuery = (id?: string, enabled = true) =>
  useQuery({
    queryKey: ['admin-station', id],
    queryFn: ({ signal }) => adminControllerGetStation(id!, undefined, signal),
    enabled: enabled && Boolean(id)
  });

export const useAdminRolesQuery = (enabled = true) =>
  useQuery({
    queryKey: ['admin-roles'],
    queryFn: ({ signal }) => adminControllerListRoles(undefined, signal),
    enabled
  });

export const useAdminPermissionsQuery = (enabled = true) =>
  useQuery({
    queryKey: ['admin-permissions'],
    queryFn: ({ signal }) => adminControllerListPermissions(undefined, signal),
    enabled
  });

export const useAdminEngineEventsQuery = (enabled = true, params?: AdminControllerListEngineEventsParams) =>
  useQuery({
    queryKey: ['admin-engine-events', params],
    queryFn: ({ signal }) => adminControllerListEngineEvents(params, undefined, signal),
    enabled,
    refetchInterval: enabled ? 30_000 : false
  });

export const useAdminUserActions = () => {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    queryClient.invalidateQueries({ queryKey: ['admin-user'] });
  };

  return {
    ban: useMutation({ mutationFn: (id: string) => adminControllerBanUser(id), onSuccess: () => { toast.success('Пользователь забанен'); invalidate(); } }),
    unban: useMutation({ mutationFn: (id: string) => adminControllerUnbanUser(id), onSuccess: () => { toast.success('Пользователь разбанен'); invalidate(); } }),
    delete: useMutation({ mutationFn: (id: string) => adminControllerDeleteUser(id), onSuccess: () => { toast.success('Пользователь удален'); invalidate(); } }),
    restore: useMutation({ mutationFn: (id: string) => adminControllerRestoreUser(id), onSuccess: () => { toast.success('Пользователь восстановлен'); invalidate(); } }),
    assignRole: useMutation({
      mutationFn: ({ userId, payload }: { userId: string; payload: AssignRoleBodyDTO }) => adminControllerAssignRole(userId, payload),
      onSuccess: () => { toast.success('Роль назначена'); invalidate(); }
    }),
    removeRole: useMutation({
      mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) => adminControllerRemoveRole(userId, roleId),
      onSuccess: () => { toast.success('Роль снята'); invalidate(); }
    })
  };
};

export const useAdminStationActions = () => {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-stations'] });
    queryClient.invalidateQueries({ queryKey: ['admin-station'] });
    queryClient.invalidateQueries({ queryKey: ['admin-engine-events'] });
  };

  return {
    update: useMutation({
      mutationFn: ({ stationId, payload }: { stationId: string; payload: PartialCreateStationBodyDTO }) =>
        adminControllerUpdateStation(stationId, payload),
      onSuccess: () => { toast.success('Станция обновлена'); invalidate(); }
    }),
    delete: useMutation({ mutationFn: (id: string) => adminControllerDeleteStation(id), onSuccess: () => { toast.success('Станция удалена'); invalidate(); } }),
    start: useMutation({ mutationFn: (id: string) => adminControllerStartStation(id), onSuccess: () => { toast.success('Станция запущена'); invalidate(); } }),
    stop: useMutation({ mutationFn: (id: string) => adminControllerStopStation(id), onSuccess: () => { toast.success('Станция остановлена'); invalidate(); } }),
    skip: useMutation({ mutationFn: (id: string) => adminControllerSkipStation(id), onSuccess: () => { toast.success('Трек пропущен'); invalidate(); } })
  };
};

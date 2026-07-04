import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  radioControllerCreateAudioAnnouncement,
  radioControllerCreatePlaylist,
  radioControllerCreateStation,
  radioControllerDeletePlaylist,
  radioControllerDeleteStation,
  radioControllerGetAnnouncementJob,
  radioControllerGetCurrentTrack,
  radioControllerGetDailySchedule,
  radioControllerGetPublicStation,
  radioControllerGetPublicStationRuntime,
  radioControllerGetStation,
  radioControllerGetStationDashboard,
  radioControllerGetStationRuntime,
  radioControllerListPlaylists,
  radioControllerListStations,
  radioControllerReorderPlaylistItems,
  radioControllerSetActivePlaylist,
  radioControllerSetDailySchedule,
  radioControllerSkipStation,
  radioControllerStartStation,
  radioControllerStopStation,
  radioControllerUpdatePlaylist,
  radioControllerUpdateStation,
  radioControllerUploadPlaylistItem
} from '@shared/api/generated/endpoints/radio/radio';
import { libraryControllerDeleteTrack } from '@shared/api/generated/endpoints/library/library';
import {
  queueControllerAddNext,
  queueControllerGetQueue,
  queueControllerRemoveItem,
  queueControllerReorderQueue,
  queueControllerShuffleQueue
} from '@shared/api/generated/endpoints/queue/queue';
import type {
  CreatePlaylistBodyDTO,
  CreateStationBodyDTO,
  PartialCreatePlaylistBodyDTO,
  PartialCreateStationBodyDTO,
  PutDailyScheduleBodyDTO,
  RadioControllerCreateAudioAnnouncementBody,
  SetActivePlaylistBodyDTO
} from '@shared/api/generated/model';
import { invalidateStationData } from '@shared/lib/query';

export const useStationsQuery = (enabled = true) =>
  useQuery({
    queryKey: ['stations'],
    queryFn: ({ signal }) => radioControllerListStations(undefined, signal),
    enabled
  });

export const useStationQuery = (stationId?: string, enabled = true) =>
  useQuery({
    queryKey: ['station', stationId],
    queryFn: ({ signal }) => radioControllerGetStation(stationId!, undefined, signal),
    enabled: enabled && Boolean(stationId)
  });

export const useCreateStationMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStationBodyDTO) => radioControllerCreateStation(payload),
    onSuccess: () => {
      toast.success('Станция создана');
      queryClient.invalidateQueries({ queryKey: ['stations'] });
    }
  });
};

export const useUpdateStationMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PartialCreateStationBodyDTO) => radioControllerUpdateStation(stationId, payload),
    onSuccess: () => {
      toast.success('Настройки станции сохранены');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useDeleteStationMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => radioControllerDeleteStation(id),
    onSuccess: () => {
      toast.success('Станция удалена');
      queryClient.invalidateQueries({ queryKey: ['stations'] });
    }
  });
};

export const useStationDashboardQuery = (stationId?: string) =>
  useQuery({
    queryKey: ['station-dashboard', stationId],
    queryFn: ({ signal }) => radioControllerGetStationDashboard(stationId!, undefined, signal),
    enabled: Boolean(stationId),
    refetchInterval: 20_000
  });

export const useStationRuntimeQuery = (stationId?: string, enabled = true) =>
  useQuery({
    queryKey: ['station-runtime', stationId],
    queryFn: ({ signal }) => radioControllerGetStationRuntime(stationId!, undefined, signal),
    enabled: enabled && Boolean(stationId),
    refetchInterval: 12_000
  });

export const useCurrentTrackQuery = (stationId?: string, enabled = true) =>
  useQuery({
    queryKey: ['current-track', stationId],
    queryFn: ({ signal }) => radioControllerGetCurrentTrack(stationId!, undefined, signal),
    enabled: enabled && Boolean(stationId),
    refetchInterval: 8_000
  });

export const usePublicStationQuery = (slug?: string) =>
  useQuery({
    queryKey: ['public-station', slug],
    queryFn: ({ signal }) => radioControllerGetPublicStation(slug!, undefined, signal),
    enabled: Boolean(slug)
  });

export const usePublicRuntimeQuery = (slug?: string) =>
  useQuery({
    queryKey: ['public-runtime', slug],
    queryFn: ({ signal }) => radioControllerGetPublicStationRuntime(slug!, undefined, signal),
    enabled: Boolean(slug),
    refetchInterval: 10_000
  });

export const usePlaybackMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: 'start' | 'stop' | 'skip') => {
      if (action === 'start') return radioControllerStartStation(stationId);
      if (action === 'stop') return radioControllerStopStation(stationId);
      return radioControllerSkipStation(stationId);
    },
    onSuccess: (_, action) => {
      toast.success(action === 'start' ? 'Эфир запущен' : action === 'stop' ? 'Эфир остановлен' : 'Трек пропущен');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const usePlaylistsQuery = (stationId?: string, enabled = true) =>
  useQuery({
    queryKey: ['playlists', stationId],
    queryFn: ({ signal }) => radioControllerListPlaylists(stationId!, undefined, signal),
    enabled: enabled && Boolean(stationId)
  });

export const useAllStationPlaylistsQuery = (stationIds: string[], enabled = true) =>
  useQueries({
    queries: stationIds.map((stationId) => ({
      queryKey: ['playlists', stationId],
      queryFn: ({ signal }: { signal: AbortSignal }) => radioControllerListPlaylists(stationId, undefined, signal),
      enabled: enabled && Boolean(stationId)
    }))
  });

export const useCreatePlaylistMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePlaylistBodyDTO) => radioControllerCreatePlaylist(stationId, payload),
    onSuccess: () => {
      toast.success('Плейлист создан');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useUpdatePlaylistMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, payload }: { playlistId: string; payload: PartialCreatePlaylistBodyDTO }) =>
      radioControllerUpdatePlaylist(playlistId, payload),
    onSuccess: () => {
      toast.success('Плейлист обновлен');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useDeletePlaylistMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (playlistId: string) => radioControllerDeletePlaylist(playlistId),
    onSuccess: () => {
      toast.success('Плейлист удален');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useSetActivePlaylistMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SetActivePlaylistBodyDTO) => radioControllerSetActivePlaylist(stationId, payload),
    onSuccess: () => {
      toast.success('Активный плейлист обновлен');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useUploadTrackMutation = (stationId: string, playlistId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, title, artist }: { file: File; title?: string; artist?: string }) =>
      radioControllerUploadPlaylistItem(playlistId, { file, title, artist }),
    onSuccess: () => {
      toast.success('Трек загружен');
      invalidateStationData(queryClient, stationId);
    }
  });
};


export const useRemovePlaylistTrackMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (trackId: string) => libraryControllerDeleteTrack(trackId),
    onSuccess: () => {
      toast.success('Трек удален из плейлиста');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useReorderPlaylistItemsMutation = (stationId: string, playlistId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemIds: string[]) => radioControllerReorderPlaylistItems(playlistId, { itemIds }),
    onSuccess: () => {
      toast.success('Порядок плейлиста обновлен');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useDailyScheduleQuery = (stationId?: string, enabled = true) =>
  useQuery({
    queryKey: ['daily-schedule', stationId],
    queryFn: ({ signal }) => radioControllerGetDailySchedule(stationId!, undefined, signal),
    enabled: enabled && Boolean(stationId)
  });

export const useSetDailyScheduleMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PutDailyScheduleBodyDTO) => radioControllerSetDailySchedule(stationId, payload),
    onSuccess: () => {
      toast.success('Расписание сохранено');
      invalidateStationData(queryClient, stationId);
      queryClient.invalidateQueries({ queryKey: ['daily-schedule', stationId] });
    }
  });
};

export const useCreateAudioAnnouncementMutation = (stationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RadioControllerCreateAudioAnnouncementBody) => radioControllerCreateAudioAnnouncement(stationId, payload),
    onSuccess: () => {
      toast.success('Объявление отправлено в обработку');
      invalidateStationData(queryClient, stationId);
    }
  });
};

export const useAnnouncementJobQuery = (jobId?: string) =>
  useQuery({
    queryKey: ['announcement-job', jobId],
    queryFn: ({ signal }) => radioControllerGetAnnouncementJob(jobId!, undefined, signal),
    enabled: Boolean(jobId),
    refetchInterval: (query) => (query.state.data?.status === 'ready' || query.state.data?.status === 'sent' || query.state.data?.status === 'failed' ? false : 5_000)
  });

export const useQueueQuery = (stationId?: string, enabled = true) =>
  useQuery({
    queryKey: ['queue', stationId],
    queryFn: ({ signal }) => queueControllerGetQueue(stationId!, undefined, signal),
    enabled: enabled && Boolean(stationId)
  });

export const useQueueMutations = (stationId: string) => {
  const queryClient = useQueryClient();
  const onSuccess = () => invalidateStationData(queryClient, stationId);

  return {
    reorder: useMutation({
      mutationFn: (itemIds: string[]) => queueControllerReorderQueue(stationId, { itemIds }),
      onSuccess: () => {
        toast.success('Очередь обновлена');
        onSuccess();
      }
    }),
    addNext: useMutation({
      mutationFn: (trackId: string) => queueControllerAddNext(stationId, { trackId }),
      onSuccess: () => {
        toast.success('Трек добавлен следующим');
        onSuccess();
      }
    }),
    remove: useMutation({
      mutationFn: (itemId: string) => queueControllerRemoveItem(stationId, itemId),
      onSuccess: () => {
        toast.success('Трек удален из очереди');
        onSuccess();
      }
    }),
    shuffle: useMutation({
      mutationFn: () => queueControllerShuffleQueue(stationId),
      onSuccess: () => {
        toast.success('Очередь перемешана');
        onSuccess();
      }
    })
  };
};

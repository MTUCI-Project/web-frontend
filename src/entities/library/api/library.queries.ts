import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  libraryControllerDeleteTrack,
  libraryControllerListTracks,
  libraryControllerUpdateTrack
} from '@shared/api/generated/endpoints/library/library';
import type { LibraryControllerListTracksParams, UpdateTrackBodyDTO } from '@shared/api/generated/model';

export const useLibraryTracksQuery = (params?: LibraryControllerListTracksParams, enabled = true) =>
  useQuery({
    queryKey: ['library', params],
    queryFn: ({ signal }) => libraryControllerListTracks(params, undefined, signal),
    enabled
  });

export const useUpdateTrackMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTrackBodyDTO }) => libraryControllerUpdateTrack(id, payload),
    onSuccess: () => {
      toast.success('Трек обновлен');
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
    }
  });
};

export const useDeleteTrackMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => libraryControllerDeleteTrack(id),
    onSuccess: () => {
      toast.success('Трек удален');
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
    }
  });
};

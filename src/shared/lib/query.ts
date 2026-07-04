import { QueryClient } from '@tanstack/react-query';

export const invalidateStationData = (queryClient: QueryClient, stationId?: string) => {
  queryClient.invalidateQueries({ queryKey: ['stations'] });
  queryClient.invalidateQueries({ queryKey: ['library'] });
  queryClient.invalidateQueries({ queryKey: ['playlists'] });
  if (stationId) {
    queryClient.invalidateQueries({ queryKey: ['station', stationId] });
    queryClient.invalidateQueries({ queryKey: ['station-dashboard', stationId] });
    queryClient.invalidateQueries({ queryKey: ['queue', stationId] });
    queryClient.invalidateQueries({ queryKey: ['playlists', stationId] });
  }
};

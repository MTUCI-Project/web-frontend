import type { StationRuntimeDTO, VisibleStationErrorDTO } from '@shared/api/generated/model';

export type RuntimeWsMessage =
  | { type: 'hello'; stationId: string; public: boolean }
  | { type: 'runtime'; stationId: string; data: StationRuntimeDTO }
  | { type: 'station.error'; stationId: string; error: VisibleStationErrorDTO };

import { motion } from 'framer-motion';
import { Headphones, Pause, Play, SkipForward, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { type CSSProperties } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useRuntimeWs } from '@features/runtime/lib/runtime-ws';
import { usePlaybackMutation } from '@entities/station/api/station.queries';
import type { StationRuntimeDTO } from '@shared/api/generated/model';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { formatDuration, formatPercent } from '@shared/lib/format';
import { useLiveAudio } from '@shared/lib/live-audio';
import { resolveTrackDisplay } from '@shared/lib/track-title';
import styles from './runtime-panel.module.scss';

interface RuntimePanelProps {
  stationId: string;
  streamUrl?: string | null;
  initialRuntime?: StationRuntimeDTO;
}

export const RuntimePanel = ({ stationId, streamUrl, initialRuntime }: RuntimePanelProps) => {
  const user = useSessionStore((state) => state.user);
  const canControlPlayback = hasPermission(user, 'stations.playback');
  const { runtime, status } = useRuntimeWs({ stationIdOrSlug: stationId, initialData: initialRuntime });
  const playback = usePlaybackMutation(stationId);
  const audio = useLiveAudio();
  const track = runtime?.currentTrack;
  const progress = track?.progress ?? 0;
  const isPlaying = runtime?.state === 'playing';
  const parsed = resolveTrackDisplay(track);
  const liveUrl = runtime?.streamUrl || streamUrl;

  return (
    <Card className={styles.panel}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>runtime</span>
          <h2>{track ? parsed.title : 'Трек пока не играет'}</h2>
          <p>{track ? parsed.artist : runtime?.visibleError?.message || 'Станция готова к эфиру'}</p>
        </div>
        <Badge tone={status === 'online' ? 'success' : status === 'connecting' ? 'warning' : 'muted'}>
          {status === 'online' ? <Wifi /> : <WifiOff />}
          {status}
        </Badge>
      </div>

      <div className={styles.progress} aria-label="Прогресс трека">
        <span style={{ width: formatPercent(progress) }} />
      </div>

      <div className={styles.meta}>
        <span>{formatDuration(track?.elapsedMs)}</span>
        <span>{formatDuration(track?.durationMs)}</span>
      </div>

      <audio ref={audio.audioRef} preload="none" />
      <div className={styles.listenBox}>
        <motion.button
          className={styles.listenButton}
          type="button"
          onClick={() => void audio.togglePlay(liveUrl)}
          disabled={!liveUrl}
          whileTap={{ scale: 0.94 }}
          data-playing={audio.isPlaying ? 'true' : undefined}
          aria-label={audio.isPlaying ? 'Остановить прослушивание' : 'Слушать эфир'}
        >
          {audio.isPlaying ? <Pause /> : <Headphones />}
        </motion.button>
        <button className={styles.muteButton} type="button" onClick={audio.toggleMute} disabled={!liveUrl} aria-label={audio.isMuted ? 'Включить звук' : 'Отключить звук'}>
          {audio.isMuted ? <VolumeX /> : <Volume2 />}
        </button>
        <label className={styles.volumeWrap}>
          <span>{audio.isPlaying ? 'слушаете эфир' : audio.isBuffering ? 'подключение' : 'прослушивание'}</span>
          <div className={styles.volumeControl} style={{ '--volume-fill': `${(audio.isMuted ? 0 : audio.volume) * 100}%` } as CSSProperties}>
            <i><b /></i>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={audio.isMuted ? 0 : audio.volume}
              onChange={(event) => audio.changeVolume(Number(event.target.value))}
              aria-label="Громкость прослушивания"
              disabled={!liveUrl}
            />
          </div>
        </label>
      </div>

      {canControlPlayback && (
        <div className={styles.controls}>
          <Button
            variant={isPlaying ? 'secondary' : 'primary'}
            onClick={() => playback.mutate(isPlaying ? 'stop' : 'start')}
            disabled={playback.isPending}
            icon={isPlaying ? <Pause /> : <Play />}
          >
            {isPlaying ? 'Стоп эфира' : 'В эфир'}
          </Button>
          <Button variant="ghost" onClick={() => playback.mutate('skip')} disabled={playback.isPending} icon={<SkipForward />}>
            Skip
          </Button>
        </div>
      )}
    </Card>
  );
};

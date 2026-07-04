import { motion } from 'framer-motion';
import { Copy, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { usePublicRuntimeQuery, usePublicStationQuery } from '@entities/station/api/station.queries';
import { useRuntimeWs } from '@features/runtime/lib/runtime-ws';
import type { CurrentTrackDTO } from '@shared/api/generated/model';
import { formatDuration, formatPercent } from '@shared/lib/format';
import { useLiveAudio } from '@shared/lib/live-audio';
import { parseTrackEntity } from '@shared/lib/track-title';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ErrorState } from '@shared/ui/error-state/error-state';
import { Loader } from '@shared/ui/loader/loader';
import { Logo } from '@shared/ui/logo/logo';
import styles from './listener-page.module.scss';

const copy = async (value: string) => {
  await navigator.clipboard.writeText(value);
  toast.success('Stream URL скопирован');
};

const getLiveProgress = (track?: CurrentTrackDTO | null) => {
  if (!track?.durationMs) return track?.progress ?? 0;
  const baseElapsed = track.elapsedMs ?? 0;
  const startedAt = track.startedAt ? new Date(track.startedAt).getTime() : 0;
  const elapsedFromStart = startedAt ? Date.now() - startedAt : baseElapsed;
  const elapsed = Math.max(baseElapsed, elapsedFromStart);
  return Math.min(1, Math.max(0, elapsed / track.durationMs));
};

const useTrackProgress = (track?: CurrentTrackDTO | null) => {
  const [progress, setProgress] = useState(() => getLiveProgress(track));

  useEffect(() => {
    setProgress(getLiveProgress(track));
    if (!track?.durationMs) return undefined;
    const interval = window.setInterval(() => setProgress(getLiveProgress(track)), 1000);
    return () => window.clearInterval(interval);
  }, [track]);

  return progress;
};

export const ListenerPage = () => {
  const { slug } = useParams();
  const station = usePublicStationQuery(slug);
  const runtimeQuery = usePublicRuntimeQuery(slug);
  const runtimeWs = useRuntimeWs({ stationIdOrSlug: slug, publicMode: true, initialData: runtimeQuery.data, enabled: Boolean(slug) });
  const audio = useLiveAudio();

  const runtime = runtimeWs.runtime || runtimeQuery.data;
  const track = runtime?.currentTrack;
  const parsed = useMemo(() => parseTrackEntity(track), [track]);
  const trackProgress = useTrackProgress(track);

  if (!slug) return <Navigate to="/404" replace />;
  if (station.isLoading) return <Loader fullScreen label="Открываем эфир" />;
  if (station.error) return <div className={styles.page}><ErrorState error={station.error} onRetry={() => station.refetch()} /></div>;
  if (!station.data) return <Navigate to="/404" replace />;

  const streamUrl = runtime?.streamUrl || station.data.streamUrl;
  const onAir = runtime?.desiredState === 'on_air' || station.data.desiredState === 'on_air';
  const playLabel = audio.isPlaying ? 'Пауза' : audio.isBuffering ? 'Подключаемся' : 'Слушать';
  const elapsedMs = track?.durationMs ? trackProgress * track.durationMs : track?.elapsedMs;

  return (
    <main className={styles.page}>
      <Link to="/" className={styles.brand} aria-label="Oncast">
        <Logo className={styles.brandLogo} />
      </Link>
      <section className={styles.hero}>
        <Card className={styles.playerCard}>
          <div className={styles.heading}>
            <Badge tone={onAir ? 'success' : 'muted'}>{onAir ? 'live' : 'offline'}</Badge>
            <h1>{station.data.name}</h1>
            <p>{station.data.description || station.data.genre || `/${station.data.slug}`}</p>
          </div>

          <audio ref={audio.audioRef} preload="none" />

          <div className={styles.nowPlaying}>
            <span>Сейчас играет</span>
            <strong>{track ? parsed.title : 'Эфир ожидает трек'}</strong>
            <small>{track ? parsed.artist : 'Подключитесь к потоку после запуска станции'}</small>
          </div>

          <div className={styles.trackProgress} aria-label="Прогресс текущего трека">
            <div>
              <span>{formatDuration(elapsedMs)}</span>
              <span>{formatDuration(track?.durationMs)}</span>
            </div>
            <i><b style={{ width: formatPercent(trackProgress) }} /></i>
          </div>

          <div className={styles.controls}>
            <motion.button
              className={styles.playButton}
              onClick={() => void audio.togglePlay(streamUrl)}
              disabled={!streamUrl}
              aria-label={playLabel}
              whileTap={{ scale: 0.94 }}
              data-playing={audio.isPlaying ? 'true' : undefined}
            >
              {audio.isPlaying ? <Pause /> : <Play />}
            </motion.button>
            <button className={styles.iconButton} onClick={audio.toggleMute} disabled={!streamUrl} aria-label={audio.isMuted ? 'Включить звук' : 'Отключить звук'}>
              {audio.isMuted ? <VolumeX /> : <Volume2 />}
            </button>
            <label className={styles.volumeWrap}>
              <span>{playLabel}</span>
              <div className={styles.volumeControl} style={{ '--volume-fill': `${(audio.isMuted ? 0 : audio.volume) * 100}%` } as CSSProperties}>
                <i><b /></i>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={audio.isMuted ? 0 : audio.volume}
                  onChange={(event) => audio.changeVolume(Number(event.target.value))}
                  aria-label="Громкость"
                  disabled={!streamUrl}
                />
              </div>
            </label>
          </div>

          <div className={styles.streamBox}>
            <span>Прямой поток</span>
            <strong title={streamUrl || undefined}>{streamUrl || 'Появится после запуска вещания'}</strong>
            <Button variant="secondary" icon={<Copy />} onClick={() => streamUrl && copy(streamUrl)} disabled={!streamUrl}>Копировать</Button>
          </div>
        </Card>
      </section>
    </main>
  );
};

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const withFreshStreamCursor = (url: string) => {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}oncast_live=${Date.now()}`;
};

export const useLiveAudio = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [volume, setVolume] = useState(0.85);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    audio.volume = volume;

    const sync = () => {
      setIsPlaying(!audio.paused && !audio.ended);
      setIsMuted(audio.muted);
      setVolume(audio.volume);
    };
    const buffering = () => {
      if (!audio.paused) setIsBuffering(true);
    };
    const ready = () => {
      setIsBuffering(false);
      sync();
    };
    const failed = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      toast.error('Не удалось подключиться к потоку', {
        description: 'Проверьте, что станция в эфире и stream URL доступен.'
      });
    };

    const syncEvents = ['play', 'pause', 'volumechange', 'ended'];
    syncEvents.forEach((event) => audio.addEventListener(event, sync));
    audio.addEventListener('waiting', buffering);
    audio.addEventListener('loadstart', buffering);
    audio.addEventListener('playing', ready);
    audio.addEventListener('canplay', ready);
    audio.addEventListener('error', failed);
    sync();

    return () => {
      syncEvents.forEach((event) => audio.removeEventListener(event, sync));
      audio.removeEventListener('waiting', buffering);
      audio.removeEventListener('loadstart', buffering);
      audio.removeEventListener('playing', ready);
      audio.removeEventListener('canplay', ready);
      audio.removeEventListener('error', failed);
    };
  }, [volume]);

  const stop = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    setIsBuffering(false);
    setIsPlaying(false);
  };

  const play = async (streamUrl: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = withFreshStreamCursor(streamUrl);
    audio.load();
    setIsBuffering(true);
    await audio.play();
    setIsPlaying(true);
    setIsBuffering(false);
  };

  const togglePlay = async (streamUrl?: string | null) => {
    if (!streamUrl) return;
    if (isPlaying || isBuffering) {
      stop();
      return;
    }

    try {
      await play(streamUrl);
    } catch {
      setIsBuffering(false);
      setIsPlaying(false);
      toast.error('Поток не запустился', {
        description: 'Браузер не смог начать воспроизведение. Проверьте доступность stream URL.'
      });
    }
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  };

  const changeVolume = (nextVolume: number) => {
    const value = Math.min(1, Math.max(0, nextVolume));
    setVolume(value);
    setIsMuted(value === 0);
    if (!audioRef.current) return;
    audioRef.current.volume = value;
    audioRef.current.muted = value === 0;
  };

  return { audioRef, isPlaying, isMuted, isBuffering, volume, togglePlay, toggleMute, changeVolume };
};

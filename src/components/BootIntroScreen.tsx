import { useEffect, useRef, useState } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';

export type BootIntroVariant = 'mobile' | 'desktop';

const VIDEO_SOURCES: Record<BootIntroVariant, string> = {
  mobile: '/assets/intro/boot/intro-mobile.webm',
  desktop: '/assets/intro/boot/intro-desktop.webm',
};

const EXIT_FADE_MS = 420;

export function BootIntroScreen({ variant, onComplete }: {
  variant: BootIntroVariant;
  onComplete: () => void;
}) {
  const reducedMotion = shouldReduceMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);
  const completionRef = useRef(onComplete);
  const exitTimerRef = useRef<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playBlocked, setPlayBlocked] = useState(false);

  useEffect(() => {
    completionRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.playsInline = true;
    const playback = video.play();
    void playback?.catch(() => setPlayBlocked(true));
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  function finish() {
    if (completedRef.current) return;
    completedRef.current = true;
    videoRef.current?.pause();
    setLeaving(true);
    const delay = reducedMotion ? 0 : EXIT_FADE_MS;
    exitTimerRef.current = window.setTimeout(() => completionRef.current(), delay);
  }

  function startPlayback() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    setMuted(true);
    void video.play().then(() => setPlayBlocked(false)).catch(() => setPlayBlocked(true));
  }

  function toggleAudio() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    if (playBlocked) {
      void video.play().then(() => setPlayBlocked(false)).catch(() => setPlayBlocked(true));
    }
  }

  return (
    <main
      className={`boot-intro-screen${leaving ? ' is-leaving' : ''}${reducedMotion ? ' is-reduced-motion' : ''}`}
      data-testid="boot-intro-screen"
      data-variant={variant}
      aria-label="Intro de abertura do jogo"
    >
      <video
        ref={videoRef}
        className="boot-intro-screen__video"
        data-testid="boot-intro-video"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
      >
        <source src={VIDEO_SOURCES[variant]} type="video/webm" />
      </video>
      <div className="boot-intro-screen__controls">
        {playBlocked ? (
          <button type="button" className="boot-intro-screen__control" onClick={startPlayback}>
            INICIAR INTRO
          </button>
        ) : null}
        <button
          type="button"
          className="boot-intro-screen__control"
          onClick={toggleAudio}
          aria-label={muted ? 'Ativar som da intro' : 'Desativar som da intro'}
        >
          {muted ? 'ATIVAR SOM' : 'SOM ATIVADO'}
        </button>
        <button type="button" className="boot-intro-screen__control boot-intro-screen__skip" onClick={finish}>
          PULAR
        </button>
      </div>
    </main>
  );
}

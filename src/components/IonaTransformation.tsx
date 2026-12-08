import { useEffect, useRef } from 'react';

const TRANSFORMATION_MS = 3_300;

/** Crossfade cinematográfico entre a forma demoníaca e a forma humana de Iona. */
export function IonaTransformation({ onComplete }: { onComplete: () => void }) {
  const completeRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => finish(), reducedMotion ? 100 : TRANSFORMATION_MS + 180);
    return () => window.clearTimeout(timer);
  }, []);

  function finish() {
    if (completedRef.current) return;
    completedRef.current = true;
    completeRef.current();
  }

  return (
    <div
      className="iona-transformation"
      data-testid="iona-transformation"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'iona-transformation-fadeout') finish();
      }}
    >
      <div className="iona-transformation__aura" />
      <div className="iona-transformation__sigil" />
      <div className="iona-transformation__figure">
        <img
          className="iona-transformation__demon"
          src="/assets/intro/iona.webp"
          alt=""
          draggable={false}
        />
        <img
          className="iona-transformation__human"
          src="/assets/intro/iona-human.webp"
          alt=""
          draggable={false}
        />
      </div>
      <span className="iona-transformation__light" />
    </div>
  );
}

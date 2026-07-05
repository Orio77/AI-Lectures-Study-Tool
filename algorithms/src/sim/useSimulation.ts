import { useState, useEffect, useCallback, useRef } from 'react';
import type { Step } from './types';

export interface SimState<S> {
  index: number;
  current: Step<S>;
  prev: Step<S> | undefined;
  isPlaying: boolean;
  speed: number;
  total: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  back: () => void;
  reset: () => void;
  seek: (i: number) => void;
  setSpeed: (s: number) => void;
}

export function useSimulation<S>(steps: Step<S>[]): SimState<S> {
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const stepsRef = useRef(steps);

  // Reset when steps identity changes (scenario switch — caller must useMemo)
  useEffect(() => {
    stepsRef.current = steps;
    setIndex(0);
    setIsPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (!isPlaying) return;
    const ms = 1600 / speed;
    const id = setInterval(() => {
      setIndex(i => {
        if (i >= stepsRef.current.length - 1) {
          setIsPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, ms);
    return () => clearInterval(id);
  }, [isPlaying, speed]);

  const play = useCallback(() => setIsPlaying(true), []);
  const pause = useCallback(() => setIsPlaying(false), []);
  const toggle = useCallback(() => setIsPlaying(p => !p), []);
  const next = useCallback(() => setIndex(i => Math.min(i + 1, stepsRef.current.length - 1)), []);
  const back = useCallback(() => setIndex(i => Math.max(i - 1, 0)), []);
  const reset = useCallback(() => { setIndex(0); setIsPlaying(false); }, []);
  const seek = useCallback((i: number) => setIndex(Math.max(0, Math.min(i, stepsRef.current.length - 1))), []);

  const safeIndex = Math.min(index, steps.length - 1);

  return {
    index: safeIndex,
    current: steps[safeIndex] ?? steps[0],
    prev: safeIndex > 0 ? steps[safeIndex - 1] : undefined,
    isPlaying,
    speed,
    total: steps.length,
    play,
    pause,
    toggle,
    next,
    back,
    reset,
    seek,
    setSpeed,
  };
}

import React from 'react';
import type { SimState } from './useSimulation';

interface Props {
  sim: SimState<any>;
}

export function Controls({ sim }: Props) {
  const { index, total, isPlaying, speed, toggle, back, next, reset, seek, setSpeed } = sim;

  return (
    <div className="sim-controls">
      <div className="sim-controls-row">
        <button onClick={reset} title="Reset do początku" disabled={index === 0 && !isPlaying}>⏮</button>
        <button onClick={back} title="Poprzedni krok" disabled={index === 0}>◀</button>
        <button onClick={toggle} className="play-btn" title={isPlaying ? 'Pauza' : 'Odtwórz'}>
          {isPlaying ? '⏸' : '▶'}
        </button>
        <button onClick={next} title="Następny krok" disabled={index >= total - 1}>▶</button>
        <span className="step-counter">{index + 1} / {total}</span>
        <label className="speed-control">
          <span>Prędkość:</span>
          <input
            type="range" min={0.25} max={4} step={0.25} value={speed}
            onChange={e => setSpeed(Number(e.target.value))}
          />
          <span className="speed-value">{speed}×</span>
        </label>
      </div>
      <input
        type="range"
        className="sim-timeline"
        min={0}
        max={total - 1}
        value={index}
        onChange={e => seek(Number(e.target.value))}
      />
    </div>
  );
}

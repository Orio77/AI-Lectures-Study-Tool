import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { TopicModule } from './types';
import { useSimulation } from './useSimulation';
import { Controls } from './Controls';
import { Stage } from './Stage';
import { Narration } from './Narration';

interface Props {
  module: TopicModule;
}

export function TopicPage({ module }: Props) {
  const { meta, theory, scenarios } = module;
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = scenarios[scenarioIdx];

  // Memoize so useSimulation detects scenario change via identity
  const steps = useMemo(() => scenario.build(), [scenario]);
  const sim = useSimulation(steps);

  return (
    <div className="topic-page">
      <header className="topic-header">
        <Link to="/" className="back-link">← Wszystkie tematy</Link>
        <h1>{meta.title}</h1>
        <p className="topic-summary">{meta.summary}</p>
      </header>

      {scenarios.length > 1 && (
        <div className="scenario-tabs">
          {scenarios.map((s, i) => (
            <button
              key={s.id}
              className={`scenario-tab${i === scenarioIdx ? ' active' : ''}`}
              onClick={() => setScenarioIdx(i)}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      {scenario.description && (
        <p className="scenario-desc">{scenario.description}</p>
      )}

      <div className="sim-area">
        <div className="sim-main">
          <Stage>
            {scenario.render(sim.current.state, sim.prev?.state)}
          </Stage>
          <Controls sim={sim} />
          <Narration index={sim.index} total={sim.total} narration={sim.current.narration} />
        </div>

        <aside className="sim-theory">
          <h2>Teoria</h2>
          <div className="theory-content">{theory}</div>
        </aside>
      </div>
    </div>
  );
}

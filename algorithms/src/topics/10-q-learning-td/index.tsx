import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { Legend } from '../../sim/primitives/Legend';
import { QTableCell, type QArrowDir } from '../../sim/primitives/QTableCell';

// ═════════════════════════════════════════════════════════════════════════
// GRID WORLD 4×4 — wspólna mapa dla wszystkich scenariuszy
// Start (3,0), cel (0,3) z nagrodą +10, dół (2,2) z nagrodą −5
// Każdy zwykły krok: r = −1
// ═════════════════════════════════════════════════════════════════════════

const ROWS = 4;
const COLS = 4;
const OX = 45;
const OY = 58;
const CS = 46;
const GAP = 5;

const START: [number, number] = [3, 0];
const GOAL: [number, number] = [0, 3];
const PIT: [number, number] = [2, 2];

const GAMMA = 0.9;
const ALPHA = 0.5;
const EPSILON = 0.2;

type Action = 'U' | 'D' | 'L' | 'R';
const ACTIONS: Action[] = ['U', 'D', 'L', 'R'];
const ACTION_LABEL: Record<Action, string> = { U: '↑', D: '↓', L: '←', R: '→' };

function key(r: number, c: number): string {
  return `${r},${c}`;
}

function cellCenter(r: number, c: number): { x: number; y: number } {
  return {
    x: OX + c * (CS + GAP) + CS / 2,
    y: OY + r * (CS + GAP) + CS / 2,
  };
}

function cellRect(r: number, c: number): { x: number; y: number } {
  return { x: OX + c * (CS + GAP), y: OY + r * (CS + GAP) };
}

function cellType(r: number, c: number): 'start' | 'goal' | 'pit' | 'empty' {
  if (r === GOAL[0] && c === GOAL[1]) return 'goal';
  if (r === PIT[0] && c === PIT[1]) return 'pit';
  if (r === START[0] && c === START[1]) return 'start';
  return 'empty';
}

function stepReward(r: number, c: number): number {
  if (r === GOAL[0] && c === GOAL[1]) return 10;
  if (r === PIT[0] && c === PIT[1]) return -5;
  return -1;
}

const CELL_FILL: Record<string, string> = {
  empty: '#f1f5f9',
  start: '#ecfdf5',
  goal: '#d1fae5',
  pit: '#fee2e2',
};

interface GridRenderOpts {
  agent?: [number, number];
  valueOverlay?: Record<string, number>;
  highlightCells?: string[];
  rewardFlash?: { cell: string; text: string };
  transitionArrow?: { from: [number, number]; to: [number, number] };
  title?: string;
}

function renderGrid(opts: GridRenderOpts): React.ReactNode {
  const { agent, valueOverlay, highlightCells = [], rewardFlash, transitionArrow, title } = opts;
  const cells: React.ReactNode[] = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const k = key(r, c);
      const type = cellType(r, c);
      const { x, y } = cellRect(r, c);
      const center = cellCenter(r, c);
      const highlighted = highlightCells.includes(k);

      cells.push(
        <g key={k}>
          <motion.rect
            x={x}
            y={y}
            width={CS}
            height={CS}
            rx={5}
            animate={{
              fill: highlighted ? '#dbeafe' : CELL_FILL[type],
              stroke: highlighted ? '#1d4ed8' : '#94a3b8',
              strokeWidth: highlighted ? 2.5 : 1.5,
            }}
            transition={{ duration: 0.3 }}
          />
          {type === 'goal' && (
            <text x={center.x} y={center.y - 4} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#047857">
              G
            </text>
          )}
          {type === 'pit' && (
            <text x={center.x} y={center.y - 4} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#b91c1c">
              P
            </text>
          )}
          {type === 'start' && (
            <text x={center.x} y={center.y - 4} textAnchor="middle" fontSize={9} fill="#047857">
              S
            </text>
          )}
          {valueOverlay && valueOverlay[k] !== undefined && (
            <text x={center.x} y={center.y + 10} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#7c3aed">
              V={valueOverlay[k].toFixed(1)}
            </text>
          )}
          {rewardFlash && rewardFlash.cell === k && (
            <motion.text
              x={center.x + CS / 2 + 4}
              y={center.y - CS / 2}
              fontSize={12}
              fontWeight="bold"
              fill="#ea580c"
              initial={{ opacity: 0, y: center.y - 10 }}
              animate={{ opacity: 1, y: center.y - CS / 2 - 4 }}
            >
              {rewardFlash.text}
            </motion.text>
          )}
        </g>,
      );
    }
  }

  if (transitionArrow) {
    const f = cellCenter(transitionArrow.from[0], transitionArrow.from[1]);
    const t = cellCenter(transitionArrow.to[0], transitionArrow.to[1]);
    cells.push(
      <motion.line
        key="arrow"
        x1={f.x}
        y1={f.y}
        x2={t.x}
        y2={t.y}
        stroke="#3b82f6"
        strokeWidth={2.5}
        markerEnd="url(#arrowhead)"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
      />,
    );
  }

  if (agent) {
    const ac = cellCenter(agent[0], agent[1]);
    cells.push(
      <motion.circle
        key="agent"
        cx={ac.x}
        cy={ac.y}
        r={14}
        fill="#3b82f6"
        stroke="#1e40af"
        strokeWidth={2}
        animate={{ cx: ac.x, cy: ac.y }}
        transition={{ duration: 0.4 }}
      />,
    );
  }

  return (
    <>
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#3b82f6" />
        </marker>
      </defs>
      {title && (
        <text x={OX + (COLS * (CS + GAP)) / 2} y={28} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
          {title}
        </text>
      )}
      {cells}
    </>
  );
}

function renderContrastPanel(
  x: number,
  y: number,
  rewardText: string,
  valueText: string,
  highlight: 'reward' | 'value' | 'both',
): React.ReactNode {
  return (
    <g>
      <rect x={x} y={y} width={200} height={110} rx={6} fill="#fff" stroke="#e2e8f0" strokeWidth={1.5} />
      <text x={x + 100} y={y + 18} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#0f172a">
        Porównanie
      </text>
      <rect
        x={x + 10}
        y={y + 28}
        width={180}
        height={32}
        rx={4}
        fill={highlight === 'reward' || highlight === 'both' ? '#ffedd5' : '#f8fafc'}
        stroke={highlight === 'reward' || highlight === 'both' ? '#ea580c' : '#e2e8f0'}
      />
      <text x={x + 16} y={y + 48} fontSize={10} fill="#9a3412">
        r (nagroda): {rewardText}
      </text>
      <rect
        x={x + 10}
        y={y + 68}
        width={180}
        height={32}
        rx={4}
        fill={highlight === 'value' || highlight === 'both' ? '#ede9fe' : '#f8fafc'}
        stroke={highlight === 'value' || highlight === 'both' ? '#7c3aed' : '#e2e8f0'}
      />
      <text x={x + 16} y={y + 88} fontSize={10} fill="#5b21b6">
        V(s) (wartość): {valueText}
      </text>
    </g>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Nagroda r vs wartość stanu V(s)
// ═════════════════════════════════════════════════════════════════════════

interface RewardValueState {
  agent: [number, number];
  values: Record<string, number>;
  highlightCells: string[];
  rewardFlash?: { cell: string; text: string };
  transitionArrow?: { from: [number, number]; to: [number, number] };
  panel?: { reward: string; value: string; highlight: 'reward' | 'value' | 'both' };
  showMisconception?: boolean;
}

function buildRewardVsValueSteps(): Step<RewardValueState>[] {
  const values: Record<string, number> = {
    [key(3, 0)]: 4.5,
    [key(3, 1)]: 3.8,
    [key(3, 2)]: 3.0,
    [key(0, 3)]: 0,
  };

  return [
    {
      state: {
        agent: [3, 0],
        values: { ...values },
        highlightCells: [],
      },
      narration:
        'Grid world 4×4: agent (niebieski) startuje w S, cel to G (+10 przy wejściu), dół P (−5). ' +
        'Zanim przejdziemy do Q-learningu, rozróżniamy dwa różne pojęcia: funkcję nagrody r(s,a,s′) — ' +
        'natychmiastowy sygnał za JEDEN krok — oraz funkcję wartości stanu V(s) — szacunek oczekiwanej, ' +
        'zdyskontowanej sumy PRZYSZŁYCH nagród od stanu s. To nie to samo!',
      caption: 'Start — dwa pojęcia',
    },
    {
      state: {
        agent: [3, 0],
        values: { ...values },
        highlightCells: [key(3, 0)],
        panel: { reward: '—', value: 'V(3,0) = 4.5', highlight: 'value' },
      },
      narration:
        'Przy starcie S=(3,0) widzimy V(3,0)=4.5 — to jest szacunek „ile jeszcze zdobędę z tego miejsca", ' +
        'uwzględniając wiele przyszłych kroków i nagrodę za dotarcie do G. V(s) NIE jest nagrodą za ' +
        'pojedynczy ruch; to prognoza całej reszty epizodu.',
      caption: 'V(s) przy starcie',
    },
    {
      state: {
        agent: [3, 1],
        values: { ...values },
        highlightCells: [key(3, 0), key(3, 1)],
        transitionArrow: { from: [3, 0], to: [3, 1] },
        rewardFlash: { cell: key(3, 1), text: 'r=−1' },
        panel: { reward: 'r = −1 (koszt kroku)', value: 'V(3,0) = 4.5 (prognoza)', highlight: 'both' },
      },
      narration:
        'Agent przeszedł w prawo: S→(3,1). Za TEN jeden krok środowisko zwróciło r=−1 (koszt ruchu). ' +
        'To jest funkcja nagrody — pojedyncza liczba za bieżącą tranzycję. V(3,0)=4.5 nadal opisuje ' +
        'oczekiwaną sumę przyszłych nagród, a nie ten jeden krok. Częsty błąd: mylenie r z V — nagroda ' +
        'to sygnał „tu i teraz", wartość to „co przewiduję dalej".',
      caption: 'r=−1 za jeden krok',
    },
    {
      state: {
        agent: [3, 1],
        values: { ...values },
        highlightCells: [key(3, 1)],
        panel: { reward: 'r = −1 (tylko ten krok)', value: 'V(3,1) = 3.8 (suma przyszłych)', highlight: 'both' },
        showMisconception: true,
      },
      narration:
        'Jawnie: r=−1 to nagroda za ostatnią tranzycję. V(3,1)=3.8 to osobna wielkość — oczekiwana ' +
        'zdyskontowana suma nagród od (3,1) do końca epizodu (w tym +10 za G, minus koszty kroków). ' +
        'Jeśli mylisz te pojęcia, Q-learning też będzie niejasny: aktualizujemy szacunki Q/V na podstawie ' +
        'r (natychmiast) i prognozy przyszłości (bootstrap), a nie zamiennie.',
      caption: 'r ≠ V(s)',
    },
    {
      state: {
        agent: [0, 3],
        values: { ...values },
        highlightCells: [key(0, 3)],
        rewardFlash: { cell: key(0, 3), text: 'r=+10' },
        panel: { reward: 'r = +10 (wejście w G)', value: 'V(G) = 0 (stan terminalny)', highlight: 'both' },
      },
      narration:
        'Wejście w cel G: natychmiastowa nagroda r=+10 — to duży jednorazowy sygnał za tę tranzycję. ' +
        'Po dotarciu V(G)=0, bo nie ma już przyszłych kroków (stan terminalny). Nagroda +10 to nie to samo ' +
        'co „wartość stanu G" — V mówi ile ZYSKASZ OD TEGO MOMENTU, a tu moment się kończy.',
      caption: 'r=+10 w celu',
    },
    {
      state: {
        agent: [0, 3],
        values: { ...values },
        highlightCells: [key(0, 3)],
        showMisconception: true,
      },
      narration:
        'Podsumowanie rozróżnienia: r(s,a,s′) — skalar za każdą tranzycję (np. −1 za krok, +10 za G, −5 za P). ' +
        'V(s) = E[Σ γᵗrₜ | s₀=s] — oczekiwana zdyskontowana suma przyszłych nagród. Nagroda to sygnał ' +
        'środowiska po akcji; wartość to wewnętrzny szacunek agenta. W następnym scenariuszu zobaczysz, ' +
        'jak V jest aktualizowane metodą TD, używając właśnie r oraz V(s′).',
      caption: 'Podsumowanie r vs V',
    },
  ];
}

function renderRewardVsValue(state: RewardValueState): React.ReactNode {
  return (
    <>
      {renderGrid({
        agent: state.agent,
        valueOverlay: state.values,
        highlightCells: state.highlightCells,
        rewardFlash: state.rewardFlash,
        transitionArrow: state.transitionArrow,
        title: 'Nagroda r vs wartość stanu V(s)',
      })}
      {state.panel && renderContrastPanel(310, 70, state.panel.reward, state.panel.value, state.panel.highlight)}
      {state.showMisconception && (
        <text x={310} y={200} fontSize={10} fill="#b91c1c" fontWeight="bold">
          ⚠ Częsty błąd: r ≠ V(s)
        </text>
      )}
      <Legend
        x={310}
        y={220}
        items={[
          { color: '#ea580c', label: 'r — nagroda za krok' },
          { color: '#7c3aed', label: 'V(s) — prognoza przyszłości' },
          { color: '#3b82f6', label: 'Agent' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — TD learning (bootstrap)
// ═════════════════════════════════════════════════════════════════════════

interface TDState {
  agent: [number, number];
  values: Record<string, number>;
  highlightS?: string;
  highlightSPrime?: string;
  transitionArrow?: { from: [number, number]; to: [number, number] };
  formula?: {
    vS: number;
    vSNew: number;
    vSp: number;
    r: number;
    delta: number;
  };
  showFormula?: boolean;
}

function buildTDSteps(): Step<TDState>[] {
  const vS = 0;
  const vSp = 1.5;
  const r = -1;
  const delta = r + GAMMA * vSp - vS;
  const vSNew = vS + ALPHA * delta;

  const values: Record<string, number> = {
    [key(3, 1)]: vS,
    [key(3, 2)]: vSp,
    [key(0, 3)]: 0,
    [key(2, 2)]: -2,
  };

  return [
    {
      state: {
        agent: [3, 1],
        values: { ...values },
        highlightS: key(3, 1),
      },
      narration:
        'Uczenie różnic czasowych (TD) aktualizuje V(s) bez czekania na koniec epizodu — wykorzystuje ' +
        'bootstrap: bierze bieżącą nagrodę r i własny szacunek V(s′) następnego stanu. Parametry: ' +
        `α=${ALPHA} (szybkość uczenia), γ=${GAMMA} (dyskonto). Agent stoi w s=(3,1) z V(s)=${vS}.`,
      caption: 'TD — start',
    },
    {
      state: {
        agent: [3, 1],
        values: { ...values },
        highlightS: key(3, 1),
        showFormula: true,
        formula: { vS, vSNew, vSp, r, delta },
      },
      narration:
        'Przed ruchem: V(3,1)=0. Sąsiad (3,2) ma już szacunek V(s′)=1.5 (np. z wcześniejszych epizodów). ' +
        'TD nie czeka na dotarcie do G — od razu łączy natychmiastową nagrodę z prognozą następnego stanu.',
      caption: 'V(s) i V(s′)',
    },
    {
      state: {
        agent: [3, 2],
        values: { ...values },
        highlightS: key(3, 1),
        highlightSPrime: key(3, 2),
        transitionArrow: { from: [3, 1], to: [3, 2] },
        showFormula: true,
        formula: { vS, vSNew, vSp, r, delta },
      },
      narration:
        `Agent przeszedł w prawo do s′=(3,2) i otrzymał r=−1. Błąd TD: δ = r + γV(s′) − V(s) = ` +
        `${r} + ${GAMMA}×${vSp} − ${vS} = ${delta.toFixed(2)}. Składa się z nagrody (r) i różnicy prognoz — ` +
        'to właśnie „różnica czasowa": porównujemy przewidywanie z nową informacją.',
      caption: 'Tranzycja + δ',
    },
    {
      state: {
        agent: [3, 2],
        values: { ...values, [key(3, 1)]: vSNew },
        highlightS: key(3, 1),
        showFormula: true,
        formula: { vS, vSNew, vSp, r, delta },
      },
      narration:
        `Aktualizacja: V(s) ← V(s) + α·δ = ${vS} + ${ALPHA}×${delta.toFixed(2)} = ${vSNew.toFixed(2)}. ` +
        'Komórka (3,1) podnosi V z 0 do 0.18 — agent „przeniósł" część wartości wstecz z s′, nie czekając ' +
        'na pełny epizod. To bootstrap: używamy szacunku V(s′), który sam może być niedokładny.',
      caption: `V(s)←${vSNew.toFixed(2)}`,
    },
    {
      state: {
        agent: [3, 2],
        values: { ...values, [key(3, 1)]: vSNew },
        highlightS: key(3, 1),
      },
      narration:
        'Dlaczego bootstrap? Monte Carlo czekałby do końca epizodu i sumował wszystkie r. TD aktualizuje ' +
        'po każdym kroku, więc uczy się szybciej — ale wprowadza bias, bo polega na aktualnych (może błędnych) ' +
        'V(s′). Q-learning rozszerza ten pomysł na Q(s,a) zamiast V(s).',
      caption: 'Bootstrap — po co',
    },
    {
      state: {
        agent: [3, 2],
        values: { ...values, [key(3, 1)]: vSNew },
      },
      narration:
        'Wzór TD(0) dla wartości stanu: aktualizacja po jednej tranzycji (s,r,s′). W Q-learningu zamiast V(s) ' +
        'używamy Q(s,a) i max po akcjach w s′ — ale mechanizm „nagroda + zdyskontowana prognoza następnika" ' +
        'pozostaje ten sam.',
      caption: 'Most do Q-learning',
    },
  ];
}

function renderTD(state: TDState): React.ReactNode {
  const highlights = [state.highlightS, state.highlightSPrime].filter(Boolean) as string[];
  return (
    <>
      {renderGrid({
        agent: state.agent,
        valueOverlay: state.values,
        highlightCells: highlights,
        transitionArrow: state.transitionArrow,
        title: 'TD learning — jeden krok bootstrap',
      })}
      {state.showFormula && state.formula && (
        <g>
          <rect x={300} y={55} width={280} height={150} rx={6} fill="#fff" stroke="#e2e8f0" />
          <foreignObject x={308} y={62} width={265} height={140}>
            <div style={{ fontSize: 12, color: '#0f172a' }}>
              <Tex math={`\\delta = r + \\gamma V(s') - V(s) = ${state.formula.r} + ${GAMMA}\\cdot${state.formula.vSp} - ${state.formula.vS} = ${state.formula.delta.toFixed(2)}`} />
              <div style={{ marginTop: 6 }} />
              <Tex
                math={`V(s) \\leftarrow V(s) + \\alpha \\cdot \\delta = ${state.formula.vS} + ${ALPHA}\\cdot${state.formula.delta.toFixed(2)} = ${state.formula.vSNew.toFixed(2)}`}
                block
              />
            </div>
          </foreignObject>
        </g>
      )}
      <Legend
        x={300}
        y={220}
        items={[
          { color: '#7c3aed', label: 'V(s) na siatce' },
          { color: '#1d4ed8', label: 'Aktywny stan s' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Q-learning
// ═════════════════════════════════════════════════════════════════════════

type QTable = Record<string, Record<Action, number>>;

function emptyQ(): QTable {
  const q: QTable = {};
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      q[key(r, c)] = { U: 0, D: 0, L: 0, R: 0 };
    }
  }
  return q;
}

function cloneQ(q: QTable): QTable {
  const out = emptyQ();
  for (const s of Object.keys(q)) {
    for (const a of ACTIONS) {
      out[s][a] = q[s][a];
    }
  }
  return out;
}

interface QLearnState {
  agent: [number, number];
  q: QTable;
  focusState: string;
  focusAction?: Action;
  updateLine?: string;
  path: Array<[number, number]>;
  showTableFor?: string;
}

interface QStepDef {
  agent: [number, number];
  s: [number, number];
  a: Action;
  sPrime: [number, number];
  r: number;
  oldQ: number;
  maxQPrime: number;
  newQ: number;
  caption: string;
  narration: string;
}

const Q_STEPS: QStepDef[] = [
  {
    agent: [3, 0],
    s: [3, 0],
    a: 'R',
    sPrime: [3, 1],
    r: -1,
    oldQ: 0,
    maxQPrime: 0,
    newQ: -0.5,
    caption: 'Q(S,R)',
    narration:
      'Start Q-learning: tabela Q(s,a) zerowana. Agent w S=(3,0), akcja R → (3,1), r=−1. ' +
      'maxₐ′ Q(s′,a′)=0 (sąsiedztwo jeszcze nieznane). Q(S,R) ← 0 + 0.5·(−1 + 0.9·0 − 0) = −0.5.',
  },
  {
    agent: [3, 1],
    s: [3, 1],
    a: 'R',
    sPrime: [3, 2],
    r: -1,
    oldQ: 0,
    maxQPrime: 0,
    newQ: -0.5,
    caption: 'Q(3,1,R)',
    narration:
      'Krok 2: z (3,1) w prawo do (3,2), r=−1. Znowu max Q(s′,·)=0. Q(3,1,R)=−0.5. Agent buduje ' +
      'szacunki per para stan–akcja — wie, która akcja w danym stanie jest obiecująca.',
  },
  {
    agent: [3, 2],
    s: [3, 2],
    a: 'R',
    sPrime: [3, 3],
    r: -1,
    oldQ: 0,
    maxQPrime: 0,
    newQ: -0.5,
    caption: 'Q(3,2,R)',
    narration:
      'Krok 3: (3,2)→(3,3), r=−1. Omijamy dół P w (2,2). Q(3,2,R)=−0.5. Wartości ujemne oznaczają ' +
      '„spodziewany koszt" drogi — dopóki nie zobaczymy nagrody za G, szacunki są niskie.',
  },
  {
    agent: [3, 3],
    s: [3, 3],
    a: 'U',
    sPrime: [2, 3],
    r: -1,
    oldQ: 0,
    maxQPrime: 0,
    newQ: -0.5,
    caption: 'Q(3,3,U)',
    narration:
      'Krok 4: z (3,3) w górę do (2,3), r=−1. Q(3,3,U)=−0.5. Tabela Q rośnie wierszami — jeden wpis ' +
      'na każdą odwiedzoną parę (stan, akcja).',
  },
  {
    agent: [1, 3],
    s: [1, 3],
    a: 'U',
    sPrime: [0, 3],
    r: 10,
    oldQ: 0,
    maxQPrime: 0,
    newQ: 5,
    caption: 'Q(1,3,U)=5',
    narration:
      'Krok 5: z (1,3) w górę do celu G, r=+10! max Q(G,·)=0 (terminal). Q(1,3,U) ← 0 + 0.5·(10 + 0 − 0) = 5. ' +
      'Pierwszy duży wpis — akcja „w górę" przy (1,3) prowadzi do nagrody. To łączy natychmiastowe r=+10 ' +
      'z bootstrapem (tu V(G)=0).',
  },
  {
    agent: [2, 3],
    s: [2, 3],
    a: 'U',
    sPrime: [1, 3],
    r: -1,
    oldQ: -0.5,
    maxQPrime: 5,
    newQ: 1.5,
    caption: 'Backup z G',
    narration:
      'Krok 6: z (2,3) w górę, r=−1, ale max Q((1,3),·)=5 (z poprzedniego kroku). ' +
      'Q(2,3,U) ← −0.5 + 0.5·(−1 + 0.9·5 − (−0.5)) = 1.5. Wartość celu propaguje się wstecz — ' +
      'agent uczy się bez modelu środowiska (model-free).',
  },
  {
    agent: [3, 3],
    s: [3, 3],
    a: 'U',
    sPrime: [2, 3],
    r: -1,
    oldQ: -0.5,
    maxQPrime: 1.5,
    newQ: -0.08,
    caption: 'Propagacja Q',
    narration:
      'Krok 7: ponowna aktualizacja Q(3,3,U) z lepszym max Q(2,3)=1.5: nowe Q≈−0.08. Tabela się ' +
      'stabilizuje w kierunku optymalnej polityki. Odpowiedź na egzamin (exam3 Q10b): agent uczy się ' +
      'funkcji wartości akcji w stanie metodą TD i zachłanną estymacją zdyskontowanych przyszłych wzmocnień.',
  },
];

function buildQLearningSteps(): Step<QLearnState>[] {
  const steps: Step<QLearnState>[] = [];
  const q = emptyQ();
  const path: Array<[number, number]> = [[3, 0]];

  steps.push({
    state: {
      agent: [3, 0],
      q: cloneQ(q),
      focusState: key(3, 0),
      path: [[3, 0]],
    },
    narration:
      'Q-learning: tablica Q(s,a) — ile warto wykonać akcję a będąc w s. Model-free: agent nie zna ' +
      'reguł środowiska, uczy się z prób. Aktualizacja po każdej obserwowanej tranzycji (s,a,r,s′).',
    caption: 'Tabela Q — start',
  });

  for (const def of Q_STEPS) {
    const sk = key(def.s[0], def.s[1]);
    q[sk][def.a] = def.newQ;
    if (!path.some(([r, c]) => r === def.agent[0] && c === def.agent[1])) {
      path.push(def.agent);
    }
    steps.push({
      state: {
        agent: def.agent,
        q: cloneQ(q),
        focusState: sk,
        focusAction: def.a,
        updateLine:
          `Q(${def.s.join(',')},${def.a}) ← ${def.oldQ} + ${ALPHA}·(${def.r} + ${GAMMA}·${def.maxQPrime} − ${def.oldQ}) = ${def.newQ}`,
        path: [...path, def.agent],
        showTableFor: sk,
      },
      narration: def.narration,
      caption: def.caption,
    });
  }

  return steps;
}

function renderQTablePanel(
  q: QTable,
  focusState: string,
  focusAction?: Action,
  updateLine?: string,
): React.ReactNode {
  const px = 295;
  const py = 50;
  const statesToShow = [key(3, 0), key(3, 1), key(2, 3), key(1, 3), key(3, 3)];
  const unique = [...new Set([focusState, ...statesToShow])].slice(0, 5);

  let y = py + 20;
  const cells: React.ReactNode[] = [];

  cells.push(
    <text key="hdr" x={px + 90} y={py + 14} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#0f172a">
      Q(s,a)
    </text>,
  );

  for (const s of unique) {
    const best = ACTIONS.reduce((b, a) => (q[s][a] > q[s][b] ? a : b), 'U' as Action);
    cells.push(
      <text key={`lbl-${s}`} x={px} y={y + 12} fontSize={9} fill="#64748b">
        s=({s})
      </text>,
    );
    ACTIONS.forEach((a, i) => {
      cells.push(
        <QTableCell
          key={`${s}-${a}`}
          x={px + 52 + i * 50}
          y={y}
          width={44}
          height={30}
          value={q[s][a]}
          label={ACTION_LABEL[a]}
          highlight={s === focusState && a === focusAction}
          changed={s === focusState && a === focusAction}
          best={q[s][a] === q[s][best] && q[s][best] > -0.01}
          showArrow={a === best && q[s][best] > 0}
          arrowDir={a as QArrowDir}
        />,
      );
    });
    y += 38;
  }

  return (
    <g>
      <rect x={px - 8} y={py} width={280} height={y - py + 50} rx={6} fill="#fff" stroke="#e2e8f0" />
      {cells}
      {updateLine && (
        <foreignObject x={px} y={y + 4} width={265} height={50}>
          <div style={{ fontSize: 10, color: '#334155' }}>
            <Tex math={`Q(s,a) \\leftarrow Q(s,a) + \\alpha[r + \\gamma \\max_{a'} Q(s',a') - Q(s,a)]`} />
            <div style={{ marginTop: 4, fontFamily: 'monospace', fontSize: 9 }}>{updateLine}</div>
          </div>
        </foreignObject>
      )}
    </g>
  );
}

function renderQLearning(state: QLearnState): React.ReactNode {
  return (
    <>
      {renderGrid({
        agent: state.agent,
        highlightCells: [state.focusState],
        title: 'Q-learning — aktualizacje Bellmana',
      })}
      {renderQTablePanel(state.q, state.focusState, state.focusAction, state.updateLine)}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 4 — ε-greedy
// ═════════════════════════════════════════════════════════════════════════

interface EpsilonState {
  agent: [number, number];
  qValues: Record<Action, number>;
  epsilon: number;
  greedyAction: Action;
  chosenAction: Action;
  exploring: boolean;
  randomDraw: number;
  step: 'setup' | 'draw' | 'explore' | 'summary';
}

function buildEpsilonSteps(): Step<EpsilonState>[] {
  const qValues: Record<Action, number> = { U: 1.5, D: -0.8, L: 0, R: -0.3 };
  const greedyAction: Action = 'U';
  const randomDraw = 0.12;

  return [
    {
      state: {
        agent: [2, 3],
        qValues,
        epsilon: EPSILON,
        greedyAction,
        chosenAction: greedyAction,
        exploring: false,
        randomDraw,
        step: 'setup',
      },
      narration:
        `Agent w (2,3) z nauczonymi szacunkami Q: ↑=1.5, ↓=−0.8, ←=0, →=−0.3. Zachłannie (greedy) ` +
        `wybrałby ↑ (argmax Q). Ale ε-greedy z ε=${EPSILON}: z prawdop. ε eksploruje losową akcję, ` +
        `z 1−ε=${1 - EPSILON} wykorzystuje najlepszą znaną.`,
      caption: 'Q(s,·) w (2,3)',
    },
    {
      state: {
        agent: [2, 3],
        qValues,
        epsilon: EPSILON,
        greedyAction,
        chosenAction: greedyAction,
        exploring: false,
        randomDraw,
        step: 'draw',
      },
      narration:
        `Losujemy u ~ Uniform(0,1): wylosowano u=${randomDraw}. Ponieważ u=${randomDraw} < ε=${EPSILON}, ` +
        'wchodzimy w tryb EKSPLORACJI — zamiast argmax wybieramy losową akcję (każda z równym ' +
        'prawdopodobieństwem). To nie jest „funkcja hedonistyczna" — to jawny mechanizm ε-greedy.',
      caption: `u=${randomDraw} < ε`,
    },
    {
      state: {
        agent: [2, 3],
        qValues,
        epsilon: EPSILON,
        greedyAction,
        chosenAction: 'D',
        exploring: true,
        randomDraw,
        step: 'explore',
      },
      narration:
        'Eksploracja wylosowała ↓ (w dół) — akcję GORSZĄ niż ↑ (Q=−0.8 vs 1.5). Agent idzie w złym ' +
        'kierunku celowo! Dlaczego? Bez eksploracji utknąłby w lokalnie optymalnych ścieżkach i nigdy ' +
        'nie odkryłby lepszych tras ani nie zaktualizowałby przestarzałych Q. Koszt: jeden gorszy krok. ' +
        'Zysk: dane o nieznanych (s,a).',
      caption: 'Eksploracja: ↓',
    },
    {
      state: {
        agent: [3, 3],
        qValues,
        epsilon: EPSILON,
        greedyAction,
        chosenAction: 'D',
        exploring: true,
        randomDraw,
        step: 'explore',
      },
      narration:
        'Agent wykonał suboptymalny ruch ↓ do (3,3). Środowisko zwróciło r=−1 i nową tranzycję do ' +
        'aktualizacji Q(2,3,↓). Nawet „zły" krok uczy — Q-learning jest off-policy i zbiera dane z ' +
        'eksploracji.',
      caption: 'Suboptymalny krok',
    },
    {
      state: {
        agent: [2, 3],
        qValues,
        epsilon: EPSILON,
        greedyAction,
        chosenAction: 'U',
        exploring: false,
        randomDraw: 0.85,
        step: 'summary',
      },
      narration:
        `Gdyby wylosowano u=0.85 ≥ ε (prawd. 1−ε=80%), agent WYKORZYSTAŁBY ↑ — argmax Q(s,·). ` +
        'ε-greedy balansuje: większość czasu idzie najlepszą znaną akcją, czasem próbuje losowo. ' +
        'Na egzaminie: nie mylić z „polityką zachłanną zawsze" (to byłoby ε=0) ani z uczeniem polityki ' +
        'bez wartości akcji.',
      caption: '80% exploit',
    },
    {
      state: {
        agent: [2, 3],
        qValues,
        epsilon: EPSILON,
        greedyAction,
        chosenAction: 'U',
        exploring: false,
        randomDraw: 0.85,
        step: 'summary',
      },
      narration:
        'Podsumowanie ε-greedy: z prawd. ε — losowa akcja (eksploracja); z 1−ε — argmaxₐ Q(s,a) (eksploatacja). ' +
        'Q-learning uczy Q(s,a) metodą TD; ε-greedy wybiera akcje podczas uczenia. Razem: model-free RL ' +
        'bez rozróżnienia nagrody (r) i wartości (Q/V), które omówiliśmy na początku.',
      caption: 'Podsumowanie ε-greedy',
    },
  ];
}

function renderEpsilon(state: EpsilonState): React.ReactNode {
  const px = 300;
  const py = 60;
  const ac = cellCenter(state.agent[0], state.agent[1]);

  return (
    <>
      {renderGrid({
        agent: state.agent,
        highlightCells: [key(state.agent[0], state.agent[1])],
        title: 'ε-greedy — eksploracja vs eksploatacja',
      })}
      <g>
        <rect x={px} y={py} width={210} height={175} rx={6} fill="#fff" stroke="#e2e8f0" />
        <text x={px + 105} y={py + 18} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#0f172a">
          Q(2,3, ·)
        </text>
        {ACTIONS.map((a, i) => (
          <QTableCell
            key={a}
            x={px + 12 + i * 50}
            y={py + 28}
            width={44}
            height={36}
            value={state.qValues[a]}
            label={ACTION_LABEL[a]}
            best={a === state.greedyAction}
            highlight={a === state.chosenAction}
          />
        ))}
        <text x={px + 12} y={py + 88} fontSize={10} fill="#334155">
          ε = {state.epsilon} · u = {state.randomDraw}
        </text>
        <text x={px + 12} y={py + 108} fontSize={10} fill={state.exploring ? '#b45309' : '#047857'} fontWeight="bold">
          {state.exploring ? 'EKSPLORACJA (losowa akcja)' : 'EKSPLOATACJA (argmax Q)'}
        </text>
        <text x={px + 12} y={py + 128} fontSize={10} fill="#0f172a">
          Wybrano: {ACTION_LABEL[state.chosenAction]}
          {state.chosenAction !== state.greedyAction && state.exploring ? ' ≠ greedy ↑' : ''}
        </text>
        <foreignObject x={px + 8} y={py + 136} width={195} height={36}>
          <div style={{ fontSize: 10 }}>
            <Tex math={`P(\\text{explore})=\\varepsilon,\\quad P(\\text{exploit})=1-\\varepsilon`} />
          </div>
        </foreignObject>
      </g>
      {state.chosenAction && (
        <motion.line
          x1={ac.x}
          y1={ac.y}
          x2={
            ac.x +
            (state.chosenAction === 'L' ? -30 : state.chosenAction === 'R' ? 30 : 0)
          }
          y2={
            ac.y +
            (state.chosenAction === 'U' ? -30 : state.chosenAction === 'D' ? 30 : 0)
          }
          stroke={state.exploring ? '#f59e0b' : '#10b981'}
          strokeWidth={2}
          strokeDasharray={state.exploring ? '4,3' : undefined}
          markerEnd="url(#arrowhead)"
        />
      )}
      <Legend
        x={px}
        y={250}
        items={[
          { color: '#10b981', label: 'Greedy (argmax Q)' },
          { color: '#f59e0b', label: 'Eksploracja (losowa)' },
        ]}
      />
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Uczenie ze wzmocnieniem (RL) uczy agenta maksymalizować sumę nagród w środowisku bez nadzoru.
      Q-learning to model-free algorytm TD: uczy tablicową funkcję wartości akcji Q(s,a) — „ile warto
      wykonać a w stanie s". Wybór akcji podczas uczenia: ε-greedy (eksploracja vs eksploatacja).
    </p>

    <h3>Częsty błąd: nagroda ≠ wartość stanu</h3>
    <p>
      <strong>Funkcja nagrody</strong> r(s,a,s′) zwraca natychmiastowy skalar za jedną tranzycję (np. −1 za
      krok, +10 za cel, −5 za dół). <strong>Funkcja wartości stanu</strong>{' '}
      <Tex math="V(s) = \mathbb{E}\left[\sum_t \gamma^t r_t \mid s_0 = s\right]" /> to oczekiwana,
      zdyskontowana suma <em>przyszłych</em> nagród od s. Nagroda to sygnał środowiska „tu i teraz";
      wartość to wewnętrzna prognoza agenta „co będzie dalej". Mylenie tych pojęć utrudnia zrozumienie
      aktualizacji TD i Q-learningu.
    </p>

    <h3>TD learning (bootstrap)</h3>
    <p>
      Uczenie różnic czasowych aktualizuje szacunek po każdym kroku, bez czekania na koniec epizodu:
    </p>
    <Tex math="V(s) \leftarrow V(s) + \alpha \left[ r + \gamma V(s') - V(s) \right]" block />
    <p>
      Składnik <Tex math="r + \gamma V(s')" /> to bootstrapping — używamy bieżącej nagrody i własnego
      (może niedokładnego) szacunku następnika. <Tex math="\alpha" /> kontroluje szybkość uczenia,{' '}
      <Tex math="\gamma" /> dyskonto przyszłych nagród.
    </p>

    <h3>Q-learning</h3>
    <p>
      Q(s,a) przechowuje wartość pary stan–akcja. Aktualizacja (off-policy, max po następniku):
    </p>
    <Tex
      math="Q(s,a) \leftarrow Q(s,a) + \alpha \left[ r + \gamma \max_{a'} Q(s',a') - Q(s,a) \right]"
      block
    />
    <p>
      Agent uczy się funkcji wartości akcji w stanie metodą TD i zachłanną estymacją zdyskontowanych
      przyszłych wzmocnień (exam3 Q10, poprawna odpowiedź b). Nie wymaga modelu środowiska — wystarczą
      obserwowane tranzycje (s,a,r,s′).
    </p>

    <h3>ε-greedy</h3>
    <p>
      Z prawdopodobieństwem <Tex math="\varepsilon" /> wybierz losową akcję (eksploracja); z{' '}
      <Tex math="1 - \varepsilon" /> wybierz <Tex math="\arg\max_a Q(s,a)" /> (eksploatacja). To nie
      „funkcja hedonistyczna" — to jawny kompromis między próbowaniem nowych akcji a wykorzystaniem
      najlepszego znanego ruchu.
    </p>

    <h3>Złożoność i gwarancje</h3>
    <ul>
      <li>
        Tablicowe Q-learning: <Tex math="O(|S| \cdot |A|)" /> pamięci; aktualizacja{' '}
        <Tex math="O(1)" /> na krok.
      </li>
      <li>
        Zbieżność (uproszczenie): przy odwiedzaniu każdej pary (s,a) nieskończenie często i odpowiednich
        warunkach na α — Q zbiega do Q*.
      </li>
      <li>Model-free: agent nie potrzebuje przejść P(s′|s,a) — uczy się z interakcji.</li>
    </ul>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '10',
    slug: '10-q-learning-td',
    title: 'Q-learning, TD i ε-greedy',
    category: 'rl-llm-rag',
    summary:
      'Grid world: rozróżnienie nagrody r vs V(s), jeden krok TD z bootstrapem, aktualizacje Q-learning ' +
      'na tabeli Q(s,a) oraz wybór akcji ε-greedy z suboptymalną eksploracją.',
  },

  theory,

  scenarios: [
    {
      id: 'reward-vs-value',
      title: '1. Nagroda r vs wartość V(s)',
      description: 'Kontrast natychmiastowego sygnału r(s,a,s′) z prognozą V(s) — korekta częstej pomyłki.',
      build: buildRewardVsValueSteps,
      render: (state: RewardValueState) => renderRewardVsValue(state),
    },
    {
      id: 'td-learning',
      title: '2. TD learning — bootstrap',
      description: 'Jeden krok V(s) ← V(s) + α[r + γV(s′) − V(s)] z konkretnymi liczbami.',
      build: buildTDSteps,
      render: (state: TDState) => renderTD(state),
    },
    {
      id: 'q-learning',
      title: '3. Q-learning na siatce',
      description: 'Tabela Q(s,a) i kilka aktualizacji Bellmana w grid world — propagacja wartości od celu.',
      build: buildQLearningSteps,
      render: (state: QLearnState) => renderQLearning(state),
    },
    {
      id: 'epsilon-greedy',
      title: '4. ε-greedy',
      description: 'Eksploracja losuje gorszą akcję mimo wysokiego Q — dlaczego to konieczne.',
      build: buildEpsilonSteps,
      render: (state: EpsilonState) => renderEpsilon(state),
    },
  ],
};

export default module;

void motion;

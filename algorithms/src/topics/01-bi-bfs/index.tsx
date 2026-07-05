import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { GridLink } from '../../sim/primitives/GridLink';
import { Legend } from '../../sim/primitives/Legend';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNY GRAF nieskierowany, nieważony — ten sam w obu scenariuszach BFS.
//
// Najkrótsza ścieżka S→G: S–A–M–G (3 krawędzie).
// Gałąź S–B–C–D–M to „pułapka” dla jednokierunkowego BFS: musi rozszerzyć
// szeroki front, zanim trafi w G. Bi-BFS spotyka się w M po znacznie mniejszej
// liczbie odwiedzonych węzłów (5 vs 7).
// ═════════════════════════════════════════════════════════════════════════

interface NodeDef {
  id: string;
  x: number;
  y: number;
}

const NODES: NodeDef[] = [
  { id: 'S', x: 90, y: 230 },
  { id: 'A', x: 230, y: 110 },
  { id: 'M', x: 370, y: 110 },
  { id: 'G', x: 610, y: 230 },
  { id: 'B', x: 90, y: 350 },
  { id: 'C', x: 230, y: 350 },
  { id: 'D', x: 370, y: 290 },
];

const EDGES: [string, string][] = [
  ['S', 'A'],
  ['S', 'B'],
  ['A', 'M'],
  ['B', 'C'],
  ['C', 'D'],
  ['D', 'M'],
  ['M', 'G'],
];

const ADJ: Record<string, string[]> = {};
for (const [a, b] of EDGES) {
  (ADJ[a] ??= []).push(b);
  (ADJ[b] ??= []).push(a);
}
for (const id of NODES.map((n) => n.id)) {
  ADJ[id]?.sort();
}

const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
const ALL_IDS = NODES.map((n) => n.id);
const UNI_VISITED_TOTAL = 7; // S,A,B,M,C,G,D — policzone ręcznie dla tego grafu
const BI_VISITED_TOTAL = 5; // S,A,B,G,M

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

type NodePhase =
  | 'unvisited'
  | 'frontier'
  | 'visited'
  | 'frontier-f'
  | 'frontier-b'
  | 'visited-f'
  | 'visited-b'
  | 'meet'
  | 'path'
  | 'source'
  | 'goal';

const PHASE_FILL: Record<NodePhase, string> = {
  unvisited: '#e2e8f0',
  frontier: '#3b82f6',
  visited: '#93c5fd',
  'frontier-f': '#2563eb',
  'frontier-b': '#7c3aed',
  'visited-f': '#60a5fa',
  'visited-b': '#a78bfa',
  meet: '#f59e0b',
  path: '#10b981',
  source: '#10b981',
  goal: '#8b5cf6',
};

function emptyPhaseMap(phase: NodePhase = 'unvisited'): Record<string, NodePhase> {
  const m: Record<string, NodePhase> = {};
  for (const id of ALL_IDS) m[id] = phase;
  m['S'] = 'source';
  m['G'] = 'goal';
  return m;
}

// ─── SCENARIUSZ 1 — BFS jednokierunkowe ─────────────────────────────────────

interface UniState {
  nodePhase: Record<string, NodePhase>;
  activeEdges: string[];
  frontier: string[];
  visitedCount: number;
  layer: number;
  pathEdges: string[];
  done: boolean;
}

function buildUniBfsSteps(): Step<UniState>[] {
  const steps: Step<UniState>[] = [];
  const phase = emptyPhaseMap();
  const visited = new Set<string>();
  const parent: Record<string, string | undefined> = { S: undefined };
  let frontier: string[] = ['S'];
  let layer = 0;
  const activeEdges: string[] = [];
  let pathEdges: string[] = [];
  let done = false;

  const push = (narration: string, caption: string) => {
    steps.push({
      state: {
        nodePhase: { ...phase },
        activeEdges: [...activeEdges],
        frontier: [...frontier],
        visitedCount: visited.size,
        layer,
        pathEdges: [...pathEdges],
        done,
      },
      narration,
      caption,
    });
  };

  push(
    'Start: szukamy najkrótszej ścieżki z S do G w nieskierowanym, nieważonym grafie. ' +
      'BFS jednokierunkowe trzyma kolejkę (front) węzłów do rozszerzenia i rozszerza go ' +
      'warstwa po warstwie — najpierw sąsiedzi w odległości 1, potem 2, itd. Dzięki temu ' +
      'pierwsze trafienie w G gwarantuje ścieżkę o minimalnej liczbie krawędzi.',
    'Start (front = {S})',
  );

  visited.add('S');
  phase['S'] = 'frontier';

  while (frontier.length > 0 && !done) {
    const nextFrontier: string[] = [];
    activeEdges.length = 0;
    layer += 1;

    for (const node of frontier) {
      phase[node] = node === 'S' ? 'source' : 'visited';
      for (const nb of ADJ[node]!) {
        activeEdges.push(edgeKey(node, nb));
        if (!visited.has(nb)) {
          visited.add(nb);
          parent[nb] = node;
          nextFrontier.push(nb);
          phase[nb] = 'frontier';
        }
      }
    }

    const found = nextFrontier.includes('G');
    const frontierLabel = nextFrontier.join(', ');

    push(
      `Warstwa ${layer}: rozszerzamy front {${frontier.join(', ')}} — każdy węzeł zgłasza ` +
        `nieodwiedzonych sąsiadów. Nowy front: {${frontierLabel || '∅'}}. ` +
        `Dotąd odwiedzono ${visited.size} węzłów. ` +
        (found
          ? 'G pojawiło się w tej warstwie — BFS kończy się, bo w grafie nieważonym pierwsze ' +
            'trafienie w cel musi być na najkrótszej ścieżce (żadna krótsza nie istnieje).'
          : 'G jeszcze nie w nowym froncie — musimy rozszerzyć kolejną warstwę, co kosztuje ' +
            'więcej odwiedzonych węzłów.'),
      `Warstwa ${layer}: front {${frontierLabel}}`,
    );

    if (found) {
      done = true;
      // rekonstrukcja ścieżki S→G
      const path: string[] = [];
      let cur: string | undefined = 'G';
      while (cur !== undefined) {
        path.unshift(cur);
        cur = parent[cur];
      }
      pathEdges = [];
      for (let i = 0; i < path.length - 1; i++) {
        pathEdges.push(edgeKey(path[i]!, path[i + 1]!));
      }
      for (const id of ALL_IDS) {
        if (id === 'S') phase[id] = 'source';
        else if (id === 'G') phase[id] = 'goal';
        else if (path.includes(id)) phase[id] = 'path';
        else if (visited.has(id)) phase[id] = 'visited';
        else phase[id] = 'unvisited';
      }
      phase['G'] = 'goal';

      push(
        `Znaleziono G w warstwie ${layer}. Rekonstrukcja ścieżki wstecz po wskaźnikach rodzica: ` +
          `${path.join(' → ')} (3 krawędzie). Łącznie odwiedzono ${visited.size} węzłów — ` +
          'w tym C i D, które leżą na dłuższej gałęzi S–B–C–D–M i nie były potrzebne do ' +
          'odpowiedzi, ale BFS musiał je zbadać, bo rozszerza front systematycznie we wszystkich ' +
          'kierunkach naraz. W następnym scenariuszu ten sam graf da krótszą ścieżkę przy ' +
          `mniejszej liczbie odwiedzonych węzłów (${BI_VISITED_TOTAL}).`,
        `Ścieżka: ${path.join('→')} (${visited.size} węzłów)`,
      );
      break;
    }

    frontier = nextFrontier;
  }

  return steps;
}

// ─── SCENARIUSZ 2 — Bi-BFS ───────────────────────────────────────────────────

interface BiState {
  nodePhase: Record<string, NodePhase>;
  activeEdgesF: string[];
  activeEdgesB: string[];
  frontierF: string[];
  frontierB: string[];
  visitedCount: number;
  meetNode: string | null;
  pathEdges: string[];
  round: number;
  done: boolean;
}

function buildBiBfsSteps(): Step<BiState>[] {
  const steps: Step<BiState>[] = [];
  const phase = emptyPhaseMap();
  const visitedF = new Set<string>(['S']);
  const visitedB = new Set<string>(['G']);
  const parentF: Record<string, string | undefined> = { S: undefined };
  const parentB: Record<string, string | undefined> = { G: undefined };
  let frontierF: string[] = ['S'];
  let frontierB: string[] = ['G'];
  let round = 0;
  let meetNode: string | null = null;
  let pathEdges: string[] = [];
  let done = false;
  const activeEdgesF: string[] = [];
  const activeEdgesB: string[] = [];

  phase['S'] = 'frontier-f';
  phase['G'] = 'frontier-b';

  const syncPhases = () => {
    for (const id of ALL_IDS) {
      if (id === 'S') {
        phase[id] = 'source';
        continue;
      }
      if (id === 'G') {
        phase[id] = 'goal';
        continue;
      }
      if (meetNode && id === meetNode) {
        phase[id] = 'meet';
        continue;
      }
      if (pathEdges.some((e) => e.includes(id)) && (id === 'A' || id === 'M')) {
        phase[id] = 'path';
        continue;
      }
      const inF = visitedF.has(id);
      const inB = visitedB.has(id);
      const onFrontF = frontierF.includes(id);
      const onFrontB = frontierB.includes(id);
      if (onFrontF) phase[id] = 'frontier-f';
      else if (onFrontB) phase[id] = 'frontier-b';
      else if (inF && inB) phase[id] = 'meet';
      else if (inF) phase[id] = 'visited-f';
      else if (inB) phase[id] = 'visited-b';
      else phase[id] = 'unvisited';
    }
    if (meetNode) phase[meetNode] = 'meet';
    if (done) {
      phase['S'] = 'source';
      phase['G'] = 'goal';
      if (meetNode) phase[meetNode] = 'meet';
      for (const e of pathEdges) {
        const [a, b] = e.split('-');
        if (a && a !== 'S' && a !== 'G' && a !== meetNode) phase[a] = 'path';
        if (b && b !== 'S' && b !== 'G' && b !== meetNode) phase[b] = 'path';
      }
      phase['A'] = 'path';
      phase['M'] = 'meet';
    }
  };

  const visitedTotal = () => {
    const u = new Set([...visitedF, ...visitedB]);
    return u.size;
  };

  const push = (narration: string, caption: string) => {
    syncPhases();
    steps.push({
      state: {
        nodePhase: { ...phase },
        activeEdgesF: [...activeEdgesF],
        activeEdgesB: [...activeEdgesB],
        frontierF: [...frontierF],
        frontierB: [...frontierB],
        visitedCount: visitedTotal(),
        meetNode,
        pathEdges: [...pathEdges],
        round,
        done,
      },
      narration,
      caption,
    });
  };

  push(
    'Start Bi-BFS: dwa równoległe fronty — jeden rośnie od S (niebieski), drugi od G (fioletowy). ' +
      'Na przemian rozszerzamy każdy front o jedną warstwę i sprawdzamy, czy jakiś węzeł ' +
      'pojawił się już po drugiej stronie (przecięcie zbiorów odwiedzonych). Spotkanie w ' +
      'środku oznacza znalezienie najkrótszej ścieżki bez przeszukiwania całego grafu od jednej strony.',
    'Start (dwa fronty)',
  );

  while (!done && (frontierF.length > 0 || frontierB.length > 0)) {
    // ── rozszerzenie od S ──
    if (frontierF.length > 0 && !done) {
      round += 1;
      activeEdgesF.length = 0;
      const nextF: string[] = [];
      for (const node of frontierF) {
        if (node !== 'S') phase[node] = 'visited-f';
        for (const nb of ADJ[node]!) {
          activeEdgesF.push(edgeKey(node, nb));
          if (!visitedF.has(nb)) {
            visitedF.add(nb);
            parentF[nb] = node;
            nextF.push(nb);
          }
          if (visitedB.has(nb)) {
            meetNode = nb;
            done = true;
            break;
          }
        }
        if (done) break;
      }
      frontierF = nextF;
      for (const n of frontierF) phase[n] = 'frontier-f';

      push(
        `Runda ${round} — front od S: rozszerzamy {${[...visitedF].filter((n) => frontierF.includes(n) || n === 'S').join(', ')}} → ` +
          `nowy front {${frontierF.join(', ') || '∅'}}. Odwiedzone od strony S: {${[...visitedF].join(', ')}}. ` +
          (done
            ? `Węzeł ${meetNode} jest już odwiedzony od strony G — fronty spotkały się w środku! ` +
              'To jest moment zatrzymania: najkrótsza ścieżka przechodzi przez ten węzeł.'
            : `Brak przecięcia z {${[...visitedB].join(', ')}} — kontynuujemy od strony G.`),
        done ? `Spotkanie w ${meetNode}!` : `Runda ${round}: front od S`,
      );
    }

    if (done) break;

    // ── rozszerzenie od G ──
    if (frontierB.length > 0) {
      round += 1;
      activeEdgesB.length = 0;
      const nextB: string[] = [];
      for (const node of frontierB) {
        if (node !== 'G') phase[node] = 'visited-b';
        for (const nb of ADJ[node]!) {
          activeEdgesB.push(edgeKey(node, nb));
          if (!visitedB.has(nb)) {
            visitedB.add(nb);
            parentB[nb] = node;
            nextB.push(nb);
          }
          if (visitedF.has(nb)) {
            meetNode = nb;
            done = true;
            break;
          }
        }
        if (done) break;
      }
      frontierB = nextB;
      for (const n of frontierB) phase[n] = 'frontier-b';

      push(
        `Runda ${round} — front od G: rozszerzamy wstecz → nowy front {${frontierB.join(', ') || '∅'}}. ` +
          `Odwiedzone od strony G: {${[...visitedB].join(', ')}}. ` +
          (done
            ? `Przecięcie w ${meetNode}! Fronty spotkały się — nie trzeba dalej rozszerzać węzłów ` +
              'takich jak C czy D po stronie S.'
            : `Brak przecięcia — wracamy do rozszerzania od S.`),
        done ? `Spotkanie w ${meetNode}!` : `Runda ${round}: front od G`,
      );
    }
  }

  if (meetNode) {
    // rekonstrukcja: S→...→meet + meet→...→G (wstecz po parentB)
    const left: string[] = [];
    let cur: string | undefined = meetNode;
    while (cur !== undefined) {
      left.unshift(cur);
      cur = parentF[cur];
    }
    const right: string[] = [];
    cur = parentB[meetNode];
    while (cur !== undefined) {
      right.push(cur);
      cur = parentB[cur];
    }
    const fullPath = [...left, ...right];
    pathEdges = [];
    for (let i = 0; i < fullPath.length - 1; i++) {
      pathEdges.push(edgeKey(fullPath[i]!, fullPath[i + 1]!));
    }
    done = true;
    syncPhases();

    push(
      `Rekonstrukcja ścieżki: od S w dół po parentF dostajemy ${left.join(' → ')}, od G w górę ` +
        `po parentB dokładamy ${right.length ? right.join(' → ') : '(brak)'}. ` +
        `Pełna najkrótsza ścieżka: ${fullPath.join(' → ')} — ta sama co w BFS jednokierunkowym, ` +
        `ale odwiedzono tylko ${visitedTotal()} węzłów zamiast ${UNI_VISITED_TOTAL}. Węzły C i D ` +
        'w ogóle nie zostały zbadane, bo fronty spotkały się w M, zanim jednokierunkowy BFS ' +
        'musiałby je rozszerzyć w warstwie 3.',
      `Ścieżka ${fullPath.join('→')} (${visitedTotal()} vs ${UNI_VISITED_TOTAL})`,
    );
  }

  return steps;
}

// ─── SCENARIUSZ 3 — Złożoność i intuicja ─────────────────────────────────────

interface ComplexityState {
  step: number;
  highlightUni: boolean;
  highlightBi: boolean;
  showMeet: boolean;
  b: number;
  d: number;
}

function buildComplexitySteps(): Step<ComplexityState>[] {
  const b = 3;
  const d = 6;
  return [
    {
      state: { step: 1, highlightUni: false, highlightBi: false, showMeet: false, b, d },
      narration:
        'Wyobraź sobie przestrzeń stanów jako drzewo z rozgałęzieniem b (każdy stan ma b ' +
        'następców) i głębokością rozwiązania d (d kroków od startu do celu). Jednokierunkowy ' +
        'BFS musi „wypchnąć” front przez wszystkie d poziomów — na ostatnim poziomie może być ' +
        'rzędu b^d węzłów do sprawdzenia.',
      caption: 'Drzewo stanów (b, d)',
    },
    {
      state: { step: 2, highlightUni: true, highlightBi: false, showMeet: false, b, d },
      narration:
        `BFS jednokierunkowe: w najgorszym przypadku odwiedza węzły na głębokościach 0, 1, …, d. ` +
        `Liczba węzłów rośnie jak ${b}^k na poziomie k, więc łączna złożoność czasowa to ` +
        `O(${b}^d) — wykładnicza w głębokości d. Na diagramie niebieski obszar to całe drzewo ` +
        'rosnące od startu.',
      caption: 'O(b^d) — jeden front',
    },
    {
      state: { step: 3, highlightUni: false, highlightBi: true, showMeet: false, b, d },
      narration:
        'Bi-BFS uruchamia DWA fronty: jeden od stanu początkowego, drugi od docelowego. Każdy ' +
        `rośnie tylko do głębokości około d/2 (tu: ${d / 2} poziomów), zanim się spotkają. ` +
        `Zamiast jednego drzewa głębokości d mamy dwa płytsze — każde o rozmiarze rzędu ${b}^{d / 2}.`,
      caption: 'Dwa fronty po d/2',
    },
    {
      state: { step: 4, highlightUni: false, highlightBi: true, showMeet: true, b, d },
      narration:
        `Spotkanie w połowie „dokładnie połowi” efektywną głębokość przeszukiwania: zamiast ` +
        `O(${b}^d) dostajemy O(${b}^{d / 2} + ${b}^{d / 2}) = O(${b}^{d / 2}). Dla b=${b}, d=${d} ` +
        `to ${b}^${d} = ${Math.pow(b, d)} węzłów vs 2·${b}^{d / 2} = ${2 * Math.pow(b, d / 2)} — ` +
        'rząd wielkości mniej. To ta sama optymalna ścieżka, ale eksplorujemy „cieńszy” słup ' +
        'przestrzeni stanów.',
      caption: 'Spotkanie → O(b^{d/2})',
    },
    {
      state: { step: 5, highlightUni: false, highlightBi: true, showMeet: true, b, d },
      narration:
        'Kiedy warto używać Bi-BFS? (exam1 Q1) Gdy mamy deterministycznie odwracalne operatora ' +
        '(możemy generować poprzedniki stanu — szukać „wstecz” od celu) ORAZ wydajną funkcję ' +
        'skrótu do szybkiego wykrywania przecięcia frontów (np. hash stanu). To NIE jest zawsze ' +
        'wolniejsze od BFS (mit z opcji c) — przy odpowiednich warunkach jest szybsze, choć ' +
        'zużywa pamięć na dwa zbiory odwiedzonych stanów.',
      caption: 'Kiedy stosować Bi-BFS',
    },
  ];
}

// ─── RENDEROWANIE GRAFU ──────────────────────────────────────────────────────

function GraphNode({ id, phase }: { id: string; phase: NodePhase }) {
  const n = NODE_BY_ID[id]!;
  const fill = PHASE_FILL[phase];
  const isMeet = phase === 'meet';
  const r = isMeet ? 30 : 26;

  return (
    <g>
      {isMeet && (
        <motion.circle
          cx={n.x}
          cy={n.y}
          r={38}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={3}
          strokeDasharray="6 3"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
      <motion.rect
        x={n.x - r}
        y={n.y - r}
        width={r * 2}
        height={r * 2}
        rx={8}
        animate={{ fill }}
        transition={{ duration: 0.35 }}
        stroke={isMeet ? '#d97706' : '#1e293b'}
        strokeWidth={isMeet ? 3 : 2}
      />
      <text
        x={n.x}
        y={n.y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={id.length > 1 ? 13 : 15}
        fontWeight="bold"
        fill={phase === 'unvisited' ? '#64748b' : 'white'}
        style={{ userSelect: 'none' }}
      >
        {id}
      </text>
    </g>
  );
}

function renderUni(state: UniState): React.ReactNode {
  const pathSet = new Set(state.pathEdges);

  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        BFS jednokierunkowe — front od S
      </text>

      {EDGES.map(([a, b]) => {
        const na = NODE_BY_ID[a]!;
        const nb = NODE_BY_ID[b]!;
        const key = edgeKey(a, b);
        const onPath = pathSet.has(key);
        return (
          <GridLink
            key={key}
            x1={na.x}
            y1={na.y}
            x2={nb.x}
            y2={nb.y}
            active={state.activeEdges.includes(key) || onPath}
          />
        );
      })}

      {NODES.map((n) => (
        <GraphNode key={n.id} id={n.id} phase={state.nodePhase[n.id]!} />
      ))}

      <text x={350} y={430} textAnchor="middle" fontSize={12} fill="#475569">
        Warstwa: {state.layer} · Odwiedzone węzły: {state.visitedCount}
        {state.done ? ` · Ścieżka przez ${state.pathEdges.length} krawędzi` : ''}
      </text>

      <Legend
        x={10}
        y={10}
        items={[
          { color: '#10b981', label: 'Start (S)' },
          { color: '#8b5cf6', label: 'Cel (G)' },
          { color: '#3b82f6', label: 'Front (kolejka)' },
          { color: '#93c5fd', label: 'Odwiedzone' },
          { color: '#10b981', label: 'Ścieżka', shape: 'circle' },
        ]}
      />
    </>
  );
}

function renderBi(state: BiState): React.ReactNode {
  const pathSet = new Set(state.pathEdges);
  const activeAll = new Set([...state.activeEdgesF, ...state.activeEdgesB]);

  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Bi-BFS — dwa fronty spotykające się w środku
      </text>

      {EDGES.map(([a, b]) => {
        const na = NODE_BY_ID[a]!;
        const nb = NODE_BY_ID[b]!;
        const key = edgeKey(a, b);
        const onPath = pathSet.has(key);
        const fromF = state.activeEdgesF.includes(key);
        const fromB = state.activeEdgesB.includes(key);
        return (
          <g key={key}>
            <GridLink
              x1={na.x}
              y1={na.y}
              x2={nb.x}
              y2={nb.y}
              active={activeAll.has(key) || onPath}
            />
            {(fromF || fromB) && !onPath && (
              <line
                x1={na.x}
                y1={na.y}
                x2={nb.x}
                y2={nb.y}
                stroke={fromF ? '#2563eb' : '#7c3aed'}
                strokeWidth={4}
                strokeOpacity={0.45}
              />
            )}
          </g>
        );
      })}

      {NODES.map((n) => (
        <GraphNode key={n.id} id={n.id} phase={state.nodePhase[n.id]!} />
      ))}

      <text x={350} y={418} textAnchor="middle" fontSize={12} fill="#475569">
        Runda: {state.round} · Odwiedzone (łącznie): {state.visitedCount}
        {state.meetNode ? ` · Spotkanie: ${state.meetNode}` : ''}
        {state.done ? ` · vs BFS jednokierunkowe: ${UNI_VISITED_TOTAL} węzłów` : ''}
      </text>

      <Legend
        x={10}
        y={10}
        items={[
          { color: '#2563eb', label: 'Front od S' },
          { color: '#7c3aed', label: 'Front od G' },
          { color: '#60a5fa', label: 'Odwiedzone od S' },
          { color: '#a78bfa', label: 'Odwiedzone od G' },
          { color: '#f59e0b', label: 'Punkt spotkania' },
        ]}
      />
    </>
  );
}

function renderComplexity(state: ComplexityState): React.ReactNode {
  const { b, d, highlightUni, highlightBi, showMeet } = state;
  const levels = d + 1;
  const nodeR = 7;
  const levelW = 95;
  const startX = 60;
  const midY = 240;
  const midLevel = d / 2;

  // Pozycje węzłów drzewa (uproszczone — pełne b-arno tylko wizualnie na kilku poziomach)
  const treeNodes: Array<{ x: number; y: number; side: 'uni' | 'left' | 'right'; level: number }> = [];

  for (let lvl = 0; lvl <= d; lvl++) {
    const count = Math.min(Math.pow(b, lvl), lvl <= 2 ? Math.pow(b, lvl) : 6);
    const x = startX + lvl * levelW;
    for (let i = 0; i < count; i++) {
      const y = midY + (i - (count - 1) / 2) * 28;
      let side: 'uni' | 'left' | 'right' = 'uni';
      if (highlightBi) {
        if (lvl <= midLevel) side = 'left';
        else side = 'right';
      }
      treeNodes.push({ x, y, side, level: lvl });
    }
  }

  const meetX = startX + midLevel * levelW;

  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Złożoność — spotkanie w połowie głębokości
      </text>

      {/* Poziomy */}
      {Array.from({ length: levels }, (_, lvl) => (
        <text
          key={`lv-${lvl}`}
          x={startX + lvl * levelW}
          y={55}
          textAnchor="middle"
          fontSize={10}
          fill="#94a3b8"
        >
          k={lvl}
        </text>
      ))}

      {/* Węzły drzewa */}
      {treeNodes.map((n, i) => {
        let fill = '#e2e8f0';
        if (highlightUni) fill = '#93c5fd';
        if (highlightBi && n.side === 'left') fill = '#60a5fa';
        if (highlightBi && n.side === 'right') fill = '#a78bfa';
        if (showMeet && Math.abs(n.x - meetX) < 1) fill = '#f59e0b';
        return (
          <motion.circle
            key={`tn-${i}`}
            cx={n.x}
            cy={n.y}
            r={nodeR}
            animate={{ fill }}
            transition={{ duration: 0.4 }}
          />
        );
      })}

      {/* Etykiety start / cel */}
      <text x={startX} y={midY + 80} textAnchor="middle" fontSize={11} fill="#10b981" fontWeight="bold">
        start
      </text>
      <text x={startX + d * levelW} y={midY + 80} textAnchor="middle" fontSize={11} fill="#8b5cf6" fontWeight="bold">
        cel
      </text>

      {showMeet && (
        <>
          <line
            x1={meetX}
            y1={70}
            x2={meetX}
            y2={380}
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
          <text x={meetX} y={395} textAnchor="middle" fontSize={11} fill="#d97706" fontWeight="bold">
            spotkanie (d/2)
          </text>
        </>
      )}

      {/* Wzory */}
      <g transform="translate(30, 400)">
        {highlightUni && !highlightBi && (
          <text fontSize={13} fill="#1e40af">
            Jednokierunkowe BFS: O(b^d) węzłów
          </text>
        )}
        {highlightBi && (
          <text fontSize={13} fill="#5b21b6">
            Bi-BFS: O(b^(d/2)) + O(b^(d/2)) = O(b^(d/2))
          </text>
        )}
      </g>

      <foreignObject x={420} y={70} width={260} height={200}>
        <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.6 }}>
          {state.step >= 2 && (
            <p>
              BFS: <Tex math={`O(b^{d})`} /> przy rozgałęzieniu <Tex math="b" /> i głębokości{' '}
              <Tex math="d" />.
            </p>
          )}
          {state.step >= 4 && (
            <p>
              Bi-BFS: <Tex math={`O(b^{d/2})`} /> — efektywna głębokość to <Tex math="d/2" /> z
              każdej strony.
            </p>
          )}
          {state.step >= 5 && (
            <p style={{ marginTop: 8, fontSize: 12 }}>
              Przykład: <Tex math={`b=${b}, d=${d}`} /> → <Tex math={`${b}^${d} = ${Math.pow(b, d)}`} />{' '}
              vs <Tex math={`2 \\cdot ${b}^{${d / 2}} = ${2 * Math.pow(b, d / 2)}`} />.
            </p>
          )}
        </div>
      </foreignObject>
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────

const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Przeszukiwanie wszerz (BFS) rozszerza front od stanu początkowego warstwa po warstwie i
      gwarantuje najkrótszą ścieżkę w grafie nieważonym. Dwukierunkowe BFS (Bi-BFS) uruchamia
      <strong> dwa</strong> fronty jednocześnie — od startu i od celu — i zatrzymuje się, gdy się
      spotkają. Wynik (długość najkrótszej ścieżki) jest taki sam, ale liczba odwiedzonych stanów
      może być znacznie mniejsza.
    </p>

    <h3>Mechanizm</h3>
    <ol>
      <li>
        Front <Tex math="F_s" /> startuje w stanie początkowym, front <Tex math="F_g" /> w stanie
        docelowym.
      </li>
      <li>Na przemian rozszerzamy każdy front o jedną warstwę sąsiadów.</li>
      <li>
        Po każdym rozszerzeniu sprawdzamy przecięcie zbiorów odwiedzonych — jeśli węzeł{' '}
        <Tex math="v" /> jest osiągalny z obu stron, znaleźliśmy najkrótszą ścieżkę przechodzącą
        przez <Tex math="v" />.
      </li>
      <li>
        Ścieżkę składamy z dwóch pół: od startu do <Tex math="v" /> (wskaźniki rodzica w drzewie
        od S) i od <Tex math="v" /> do celu (wskaźniki w drzewie od G).
      </li>
    </ol>

    <h3>Złożoność czasowa</h3>
    <Tex
      math="\text{BFS jednokierunkowe: } O(b^d) \qquad \text{Bi-BFS: } O(b^{d/2})"
      block
    />
    <p>
      Intuicja: zamiast jednego drzewa głębokości <Tex math="d" /> mamy dwa płytsze drzewa
      głębokości <Tex math="d/2" />. Spotkanie w środku „dokładnie połowi” wykładnik przy
      rozgałęzieniu <Tex math="b" /> — stąd kwadratowy (w wykładniku) zysk względem jednokierunkowego
      BFS.
    </p>

    <h3>Kiedy warto stosować (exam1 Q1)</h3>
    <p>
      Bi-BFS ma sens, gdy:
    </p>
    <ul>
      <li>
        Mamy <strong>deterministycznie odwracalne operatory</strong> — możemy generować poprzedniki
        stanu i szukać wstecz od celu (np. puzzle z ruchem odwracalnym).
      </li>
      <li>
        Dysponujemy <strong>wydajną funkcją skrótu</strong> (hash) do szybkiego sprawdzania, czy
        stan jest już w drugim zbiorze odwiedzonych — bez tego wykrywanie spotkania jest drogie.
      </li>
      <li>
        Wiemy, że <strong>istnieje stosunkowo krótka ścieżka</strong> między startem a celem (inaczej
        zysk jest mniejszy).
      </li>
    </ul>

    <h3>Częste pomyłki (exam1)</h3>
    <ul>
      <li>
        <strong>„Bi-BFS jest zawsze wolniejsze, bo rozszerza dwa grafy"</strong> (opcja c) — fałsz.
        Dwa fronty tak, ale każdy rośnie tylko do <Tex math="d/2" />, więc łącznie odwiedza się
        zwykle znacznie mniej stanów niż w BFS jednokierunkowym.
      </li>
      <li>
        <strong>„Warto, gdy BFS zużywa za dużo pamięci"</strong> (opcja b) — mylące: Bi-BFS trzyma
        <em> dwa</em> zbiory odwiedzonych, więc pamięć może być większa, nie mniejsza. Zysk jest
        przede wszystkim <strong>czasowy</strong>.
      </li>
    </ul>

    <h3>Warunki poprawności</h3>
    <p>
      Bi-BFS zachowuje optymalność BFS (najkrótsza ścieżka w grafie nieważonym), o ile spotkanie
      wykrywamy poprawnie i oba kierunki przeszukiwania są równoważne (te same koszty krawędzi).
      W przestrzeni stanów wymaga odwracalności ruchów — bez tego nie da się sensownie budować
      frontu od celu.
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────

const module: TopicModule = {
  meta: {
    id: '01',
    slug: '01-bi-bfs',
    title: 'Dwukierunkowe przeszukiwanie wszerz (Bi-BFS)',
    category: 'przeszukiwanie-gry',
    summary:
      'Ten sam mały graf w trzech wariantach: BFS jednokierunkowe (7 węzłów), Bi-BFS spotykające się w M ' +
      '(5 węzłów) oraz intuicja złożoności O(b^{d/2}) vs O(b^d) — z kontekstem exam1 Q1.',
  },

  theory,

  scenarios: [
    {
      id: 'bfs-jednokierunkowe',
      title: '1. BFS jednokierunkowe',
      description:
        'Front rośnie warstwa po warstwie od S — liczymy odwiedzone węzły aż do znalezienia G.',
      build: buildUniBfsSteps,
      render: (state: UniState) => renderUni(state),
    },
    {
      id: 'bi-bfs',
      title: '2. Bi-BFS — dwa fronty',
      description:
        'Dwa fronty (od S i od G) rozszerzają się na przemian, spotykają w M, rekonstruują ścieżkę S–A–M–G.',
      build: buildBiBfsSteps,
      render: (state: BiState) => renderBi(state),
    },
    {
      id: 'zlozonosc',
      title: '3. Dlaczego O(b^{d/2})?',
      description:
        'Intuicja spotkania w połowie głębokości i kiedy warto stosować Bi-BFS (exam1 Q1).',
      build: buildComplexitySteps,
      render: (state: ComplexityState) => renderComplexity(state),
    },
  ],
};

export default module;

void motion;

import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { Legend } from '../../sim/primitives/Legend';
import { ClusterPoint, clusterColor } from '../../sim/primitives/ClusterPoint';
import { DendrogramLink, DendrogramCutLine } from '../../sim/primitives/DendrogramLink';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNE 6 PUNKTÓW 2D dla scenariuszy 1–3 (aglomeracja, łączenie, cięcie).
// Odległości euklidesowe; kolejność scalenia single-link jest jednoznaczna
// (przy remisach: leksykograficznie po etykiecie pary).
// ═════════════════════════════════════════════════════════════════════════

interface PointDef {
  id: string;
  x: number;
  y: number;
}

const POINTS: PointDef[] = [
  { id: 'A', x: 1, y: 2 },
  { id: 'B', x: 1.8, y: 2.3 },
  { id: 'C', x: 5, y: 2 },
  { id: 'D', x: 5.8, y: 2.5 },
  { id: 'E', x: 1, y: 5 },
  { id: 'F', x: 1.8, y: 5.5 },
];

const POINT_INDEX: Record<string, number> = Object.fromEntries(POINTS.map((p, i) => [p.id, i]));

function dist(a: PointDef, b: PointDef): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function fmtDist(d: number): string {
  return d.toFixed(2);
}

// Single-link aglomeracja — preobliczona sekwencja scalenia
interface MergeStep {
  a: string;
  b: string;
  height: number;
  /** Indeksy liści objęte lewym/prawym poddrzewem (do rysowania dendrogramu). */
  leftLeaves: number[];
  rightLeaves: number[];
}

const SINGLE_LINK_MERGES: MergeStep[] = [
  { a: 'A', b: 'B', height: dist(POINTS[0], POINTS[1]), leftLeaves: [0], rightLeaves: [1] },
  { a: 'E', b: 'F', height: dist(POINTS[4], POINTS[5]), leftLeaves: [4], rightLeaves: [5] },
  { a: 'C', b: 'D', height: dist(POINTS[2], POINTS[3]), leftLeaves: [2], rightLeaves: [3] },
  {
    a: 'AB', b: 'EF', height: 2.81,
    leftLeaves: [0, 1], rightLeaves: [4, 5],
  },
  {
    a: 'ABEF', b: 'CD', height: 3.2,
    leftLeaves: [0, 1, 4, 5], rightLeaves: [2, 3],
  },
];

// Układ ekranu
const SCATTER_OX = 42;
const SCATTER_OY = 248;
const SCATTER_SX = 38;
const SCATTER_SY = 34;

function ptScreen(p: PointDef): { x: number; y: number } {
  return { x: SCATTER_OX + p.x * SCATTER_SX, y: SCATTER_OY - p.y * SCATTER_SY };
}

const DEND_LEAF_Y = 355;
const DEND_ROOT_Y = 70;
const DEND_X0 = 332;
const DEND_DX = 38;
const DEND_H_SCALE = (DEND_LEAF_Y - DEND_ROOT_Y) / 3.5;

function leafX(i: number): number {
  return DEND_X0 + i * DEND_DX;
}

function mergeY(height: number): number {
  return DEND_LEAF_Y - height * DEND_H_SCALE;
}

function clusterColorsForMerge(mergesDone: number): Record<string, string> {
  const assignment: Record<string, number> = {};
  for (const p of POINTS) assignment[p.id] = POINT_INDEX[p.id];
  let nextId = POINTS.length;
  for (let m = 0; m < mergesDone; m++) {
    const merge = SINGLE_LINK_MERGES[m];
    const leftIds = merge.leftLeaves.map((i) => POINTS[i].id);
    const rightIds = merge.rightLeaves.map((i) => POINTS[i].id);
    const newId = nextId++;
    for (const id of [...leftIds, ...rightIds]) assignment[id] = newId;
  }
  const colors: Record<string, string> = {};
  for (const p of POINTS) {
    colors[p.id] = clusterColor(assignment[p.id]);
  }
  return colors;
}

// Macierz odległości (tylko górna część — singletony lub między klastrami)
function buildDistanceMatrix(mergesDone: number): { labels: string[]; matrix: (number | null)[][] } {
  // Grupy po mergesDone
  const groups: string[][] = POINTS.map((p) => [p.id]);
  for (let m = 0; m < mergesDone; m++) {
    const merge = SINGLE_LINK_MERGES[m];
    let li = -1;
    let ri = -1;
    for (let gi = 0; gi < groups.length; gi++) {
      if (merge.leftLeaves.every((i) => groups[gi].includes(POINTS[i].id))) li = gi;
      if (merge.rightLeaves.every((i) => groups[gi].includes(POINTS[i].id))) ri = gi;
    }
    if (li >= 0 && ri >= 0) {
      const merged = [...groups[li], ...groups[ri]];
      groups.splice(Math.max(li, ri), 1);
      groups.splice(Math.min(li, ri), 1);
      groups.push(merged);
    }
  }
  const labels = groups.map((g) => (g.length === 1 ? g[0] : `{${g.join(',')}}`));
  const n = groups.length;
  const matrix: (number | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let minD = Infinity;
      for (const a of groups[i]) {
        for (const b of groups[j]) {
          minD = Math.min(minD, dist(POINTS[POINT_INDEX[a]], POINTS[POINT_INDEX[b]]));
        }
      }
      matrix[i][j] = minD;
      matrix[j][i] = minD;
    }
  }
  return { labels, matrix };
}

function findMinPair(mergesDone: number): { i: number; j: number; d: number } | null {
  const { matrix } = buildDistanceMatrix(mergesDone);
  let best: { i: number; j: number; d: number } | null = null;
  for (let i = 0; i < matrix.length; i++) {
    for (let j = i + 1; j < matrix.length; j++) {
      const d = matrix[i][j];
      if (d !== null && (best === null || d < best.d)) best = { i, j, d };
    }
  }
  return best;
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Aglomeracyjne grupowanie hierarchiczne krok po kroku
// ═════════════════════════════════════════════════════════════════════════

interface AggloState {
  mergesDone: number;
  showMatrix: boolean;
  highlightPair: [string, string] | null;
  activeMergeIndex: number | null;
  colors: Record<string, string>;
}

function buildAggloSteps(): Step<AggloState>[] {
  const steps: Step<AggloState>[] = [];

  const push = (state: AggloState, narration: string, caption: string) => {
    steps.push({ state, narration, caption });
  };

  push(
    {
      mergesDone: 0,
      showMatrix: false,
      highlightPair: null,
      activeMergeIndex: null,
      colors: clusterColorsForMerge(0),
    },
    'Start aglomeracyjnego grupowania hierarchicznego: każdy z 6 punktów to osobne skupienie ' +
      '(klaster jednoelementowy). Algorytm będzie wielokrotnie scalał DWA najbliższe skupienia ' +
      '(single-link: odległość klastrów = najmniejsza odległość między dowolną parą punktów z obu ' +
      'skupień), aż zostanie jeden klaster. Po prawej zbudujemy dendrogram — wysokość gałęzi = ' +
      'odległość, przy której dwa poddrzewa zostały połączone.',
    'Start: 6 klastrów',
  );

  push(
    {
      mergesDone: 0,
      showMatrix: true,
      highlightPair: null,
      activeMergeIndex: null,
      colors: clusterColorsForMerge(0),
    },
    'Krok 1 — szukamy najbliższej pary: liczymy macierz odległości między wszystkimi parami ' +
      'punktów (odległość euklidesowa w 2D). Najmniejsza wartość poza przekątną wskazuje, które ' +
      'dwa skupienia połączyć w pierwszej iteracji. Przy single-link na tym etapie to po prostu ' +
      'najbliższa para punktów.',
    'Macierz odległości',
  );

  for (let m = 0; m < SINGLE_LINK_MERGES.length; m++) {
    const merge = SINGLE_LINK_MERGES[m];
    const leftLabels = merge.leftLeaves.map((i) => POINTS[i].id);
    const rightLabels = merge.rightLeaves.map((i) => POINTS[i].id);

    push(
      {
        mergesDone: m,
        showMatrix: true,
        highlightPair: [leftLabels[0], rightLabels[0]],
        activeMergeIndex: null,
        colors: clusterColorsForMerge(m),
      },
      `Najbliższa para skupień: ${leftLabels.join('+')} i ${rightLabels.join('+')} — odległość ` +
        `single-link = ${fmtDist(merge.height)}. To są dwa klastry, między którymi najkrótsza ` +
        'droga jest najmniejsza ze wszystkich par klastrów. Zaznaczamy je na wykresie i w macierzy.',
      `Para: ${fmtDist(merge.height)}`,
    );

    push(
      {
        mergesDone: m + 1,
        showMatrix: true,
        highlightPair: null,
        activeMergeIndex: m,
        colors: clusterColorsForMerge(m + 1),
      },
      `Scalamy ${leftLabels.join('+')} z ${rightLabels.join('+')} w jeden klaster na wysokości ` +
        `${fmtDist(merge.height)} w dendrogramie (pozioma belka łączy poddrzewa). Od teraz traktujemy ` +
        'ten związek jak jeden obiekt przy liczeniu odległości do pozostałych skupień — single-link ' +
        `bierze minimum odległości między dowolnym punktem z lewego i prawego poddrzewa. Zostało ` +
        `${6 - (m + 1)} klastrów (początkowo było 6 punktów, po ${m + 1} scaleniach jest ${6 - (m + 1)} skupień).`,
      `Scalenie ${m + 1}`,
    );
  }

  push(
    {
      mergesDone: SINGLE_LINK_MERGES.length,
      showMatrix: false,
      highlightPair: null,
      activeMergeIndex: null,
      colors: clusterColorsForMerge(SINGLE_LINK_MERGES.length),
    },
    'Koniec aglomeracji: wszystkie punkty połączone w jeden klaster korzenia dendrogramu. ' +
      'Dendrogram zapisuje CAŁĄ historię scalenia — kolejność od dołu (wczesne, małe odległości) ' +
      'do góry (późne, duże odległości). Nie trzeba z góry wybierać liczby klastrów k — można ją ' +
      'odczytać później przez cięcie drzewa na wybranej wysokości (następny scenariusz).',
    'Dendrogram kompletny',
  );

  return steps;
}

function renderDistanceMatrix(
  mergesDone: number,
  highlightPair: [string, string] | null,
): React.ReactNode {
  const { labels, matrix } = buildDistanceMatrix(mergesDone);
  const cell = 26;
  const ox = 38;
  const oy = 268;
  const n = labels.length;
  if (n > 6) return null;

  return (
    <g>
      <text x={ox} y={oy - 8} fontSize={10} fontWeight="bold" fill="#475569">
        Macierz odległości (single-link)
      </text>
      {labels.map((lab, i) => (
        <text key={`col-${i}`} x={ox + 44 + i * cell} y={oy + 12} textAnchor="middle" fontSize={8} fill="#64748b">
          {lab.length > 4 ? lab.slice(0, 4) : lab}
        </text>
      ))}
      {labels.map((lab, i) => (
        <text key={`row-${i}`} x={ox + 36} y={oy + 28 + i * cell} textAnchor="end" fontSize={8} fill="#64748b">
          {lab.length > 4 ? lab.slice(0, 4) : lab}
        </text>
      ))}
      {matrix.map((row, i) =>
        row.map((val, j) => {
          if (j <= i || val === null) return null;
          const isMin =
            highlightPair === null &&
            findMinPair(mergesDone)?.i === i &&
            findMinPair(mergesDone)?.j === j;
          const isHl =
            highlightPair !== null &&
            labels[i].includes(highlightPair[0]) &&
            labels[j].includes(highlightPair[1]);
          const hl = isMin || isHl;
          return (
            <g key={`${i}-${j}`}>
              <rect
                x={ox + 32 + j * cell}
                y={oy + 16 + i * cell}
                width={cell - 2}
                height={cell - 2}
                rx={3}
                fill={hl ? '#fef3c7' : '#f8fafc'}
                stroke={hl ? '#f59e0b' : '#e2e8f0'}
                strokeWidth={hl ? 2 : 1}
              />
              <text
                x={ox + 32 + j * cell + (cell - 2) / 2}
                y={oy + 16 + i * cell + (cell - 2) / 2 + 3}
                textAnchor="middle"
                fontSize={8}
                fontWeight={hl ? 'bold' : 'normal'}
                fill={hl ? '#b45309' : '#334155'}
              >
                {fmtDist(val)}
              </text>
            </g>
          );
        }),
      )}
    </g>
  );
}

function renderDendrogram(mergesDone: number, activeMergeIndex: number | null): React.ReactNode {
  const rendered: React.ReactNode[] = [];
  type ClusterRange = { ids: number[]; xLeft: number; xRight: number; yTop: number };
  let clusters: ClusterRange[] = POINTS.map((_, i) => ({
    ids: [i],
    xLeft: leafX(i),
    xRight: leafX(i),
    yTop: DEND_LEAF_Y,
  }));

  for (let m = 0; m < mergesDone; m++) {
    const merge = SINGLE_LINK_MERGES[m];
    const li = clusters.findIndex((c) =>
      merge.leftLeaves.every((id) => c.ids.includes(id)) && c.ids.length === merge.leftLeaves.length,
    );
    const ri = clusters.findIndex((c) =>
      merge.rightLeaves.every((id) => c.ids.includes(id)) && c.ids.length === merge.rightLeaves.length,
    );
    if (li < 0 || ri < 0) continue;
    const left = clusters[li];
    const right = clusters[ri];
    const yM = mergeY(merge.height);
    rendered.push(
      <DendrogramLink
        key={`dl-${m}`}
        xLeft={left.xLeft}
        xRight={left.xRight}
        yLeaf={left.yTop}
        yMerge={yM}
        active={activeMergeIndex === m}
      />,
    );
    rendered.push(
      <DendrogramLink
        key={`dr-${m}`}
        xLeft={right.xLeft}
        xRight={right.xRight}
        yLeaf={right.yTop}
        yMerge={yM}
        heightLabel={fmtDist(merge.height)}
        active={activeMergeIndex === m}
      />,
    );
    rendered.push(
      <motion.line
        key={`dh-${m}`}
        x1={(left.xLeft + left.xRight) / 2}
        y1={yM}
        x2={(right.xLeft + right.xRight) / 2}
        y2={yM}
        stroke={activeMergeIndex === m ? '#f59e0b' : '#64748b'}
        strokeWidth={activeMergeIndex === m ? 2.5 : 1.5}
      />,
    );
    const newCluster: ClusterRange = {
      ids: [...left.ids, ...right.ids],
      xLeft: Math.min(left.xLeft, right.xLeft),
      xRight: Math.max(left.xRight, right.xRight),
      yTop: yM,
    };
    clusters = clusters.filter((_, idx) => idx !== li && idx !== ri);
    clusters.push(newCluster);
  }

  return (
    <g>
      <text x={DEND_X0 + 100} y={48} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#475569">
        Dendrogram
      </text>
      {POINTS.map((p, i) => (
        <text key={p.id} x={leafX(i)} y={DEND_LEAF_Y + 16} textAnchor="middle" fontSize={10} fill="#64748b">
          {p.id}
        </text>
      ))}
      {rendered}
      {/* Oś wysokości */}
      <line x1={DEND_X0 - 12} y1={DEND_ROOT_Y} x2={DEND_X0 - 12} y2={DEND_LEAF_Y} stroke="#cbd5e1" strokeWidth={1} />
      <text x={DEND_X0 - 18} y={DEND_ROOT_Y + 4} textAnchor="end" fontSize={8} fill="#94a3b8">
        h↑
      </text>
    </g>
  );
}

function renderAgglo(state: AggloState): React.ReactNode {
  let mergeLine: { from: PointDef; to: PointDef } | null = null;
  if (state.highlightPair) {
    const a = POINTS.find((p) => p.id === state.highlightPair![0])!;
    const b = POINTS.find((p) => p.id === state.highlightPair![1])!;
    mergeLine = { from: a, to: b };
  }

  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Grupowanie aglomeracyjne (single-link)
      </text>

      <text x={SCATTER_OX} y={52} fontSize={11} fontWeight="bold" fill="#475569">
        Punkty 2D
      </text>
      <rect x={SCATTER_OX - 8} y={58} width={230} height={200} rx={4} fill="#fafafa" stroke="#e2e8f0" strokeWidth={1} />
      {POINTS.map((p) => {
        const s = ptScreen(p);
        const hl = state.highlightPair?.includes(p.id);
        const other = mergeLine
          ? p.id === mergeLine.from.id
            ? ptScreen(mergeLine.to)
            : p.id === mergeLine.to.id
              ? ptScreen(mergeLine.from)
              : undefined
          : undefined;
        return (
          <ClusterPoint
            key={p.id}
            x={s.x}
            y={s.y}
            label={p.id}
            color={state.colors[p.id]}
            highlight={hl}
            mergeTo={other}
          />
        );
      })}

      {state.showMatrix && renderDistanceMatrix(state.mergesDone, state.highlightPair)}

      {renderDendrogram(state.mergesDone, state.activeMergeIndex)}

      <Legend
        x={10}
        y={420}
        items={[
          { color: '#f59e0b', label: 'Najbliższa para / aktywne scalenie' },
          { color: '#3b82f6', label: 'Klastry (kolor po scaleniu)' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Kryteria łączenia (single / complete / average)
// ═════════════════════════════════════════════════════════════════════════

const LINK_POINTS: PointDef[] = [
  { id: 'A', x: 0, y: 0 },
  { id: 'B', x: 1, y: 0 },
  { id: 'C', x: 3, y: 0 },
  { id: 'D', x: 3, y: 3 },
];

const CLUSTER_LEFT = ['A', 'B'];
const CLUSTER_RIGHT = ['C', 'D'];

function linkageDistances(): { single: number; complete: number; average: number } {
  const left = CLUSTER_LEFT.map((id) => LINK_POINTS.find((p) => p.id === id)!);
  const right = CLUSTER_RIGHT.map((id) => LINK_POINTS.find((p) => p.id === id)!);
  const pairs: number[] = [];
  for (const a of left) {
    for (const b of right) pairs.push(dist(a, b));
  }
  return {
    single: Math.min(...pairs),
    complete: Math.max(...pairs),
    average: pairs.reduce((s, v) => s + v, 0) / pairs.length,
  };
}

const LINK_DIST = linkageDistances();

type LinkageKind = 'single' | 'complete' | 'average';

interface LinkageState {
  active: LinkageKind;
  showPairs: boolean;
}

function buildLinkageSteps(): Step<LinkageState>[] {
  const defs: { kind: LinkageKind; title: string; narration: string }[] = [
    {
      kind: 'single',
      title: 'Single-link (najbliższy sąsiad)',
      narration:
        `Single-link: odległość dwóch klastrów = NAJMNIEJSZA odległość między dowolną parą punktów ` +
        `(jeden z lewego, jeden z prawego). Tu najbliższe są B i C (odległość ${fmtDist(LINK_DIST.single)}), ` +
        'więc algorytm traktuje klastry jako połączone już przy tej małej wartości — stąd single-link ' +
        'ma tendencję do tworzenia długich, łańcuchowych skupień (efekt mostu).',
    },
    {
      kind: 'complete',
      title: 'Complete-link (najdalszy sąsiad)',
      narration:
        `Complete-link: odległość = NAJWIĘKSZA odległość między dowolną parą punktów z obu klastrów. ` +
        `Tu najgorsza para to A–D: ${fmtDist(LINK_DIST.complete)}. Dwa klastry są daleko dopóki ` +
        'nawet jedna para ich punktów jest daleko — daje to bardziej zwarte, kuliste skupienia, ale ' +
        'jest wrażliwy na odstające punkty (outliers).',
    },
    {
      kind: 'average',
      title: 'Average-link (średnia)',
      narration:
        `Average-link: średnia ze WSZYSTKICH par punktów między klastrami = ${fmtDist(LINK_DIST.average)}. ` +
        'To kompromis między single a complete — mniej podatny na pojedynczy most niż single-link, ' +
        'mniej konserwatywny niż complete-link. Na tym samym przykładzie trzy kryteria dają TRZY różne ' +
        'wysokości scalenia w dendrogramie, więc wynik grupowania może się różnić.',
    },
  ];

  const steps: Step<LinkageState>[] = [
    {
      state: { active: 'single', showPairs: false },
      narration:
        'Te same 4 punkty: klaster lewy {A,B} i prawy {C,D}. Zanim je scalimy, musimy zdefiniować ' +
        'odległość MIĘDZY klastrami — to kryterium łączenia (linkage). Od wyboru zależy wysokość ' +
        'belki w dendrogramie i ostateczny podział na grupy.',
      caption: 'Dwa klastry',
    },
  ];

  for (const d of defs) {
    steps.push({
      state: { active: d.kind, showPairs: true },
      narration: d.narration,
      caption: d.title,
    });
  }

  steps.push({
    state: { active: 'average', showPairs: true },
    narration:
      `Podsumowanie na tym przykładzie: single-link = ${fmtDist(LINK_DIST.single)}, complete-link = ` +
      `${fmtDist(LINK_DIST.complete)}, average-link = ${fmtDist(LINK_DIST.average)}. Ta sama para klastrów, ` +
      'trzy różne koszty scalenia — dlatego dendrogramy i liczba grup po cięciu mogą się różnić ' +
      'w zależności od wybranego kryterium.',
    caption: 'Porównanie',
  });

  return steps;
}

const LINK_SX = 55;
const LINK_SY = 42;
const LINK_OX = 80;
const LINK_OY = 280;

function linkScreen(p: PointDef): { x: number; y: number } {
  return { x: LINK_OX + p.x * LINK_SX, y: LINK_OY - p.y * LINK_SY };
}

function renderLinkage(state: LinkageState): React.ReactNode {
  const colors: Record<string, string> = { A: '#3b82f6', B: '#3b82f6', C: '#10b981', D: '#10b981' };
  const left = CLUSTER_LEFT.map((id) => LINK_POINTS.find((p) => p.id === id)!);
  const right = CLUSTER_RIGHT.map((id) => LINK_POINTS.find((p) => p.id === id)!);
  const pairs: Array<{ a: PointDef; b: PointDef; d: number }> = [];
  for (const a of left) {
    for (const b of right) pairs.push({ a, b, d: dist(a, b) });
  }
  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Kryteria łączenia klastrów
      </text>

      <rect x={50} y={55} width={280} height={250} rx={6} fill="#fafafa" stroke="#e2e8f0" />
      {LINK_POINTS.map((p) => {
        const s = linkScreen(p);
        return <ClusterPoint key={p.id} x={s.x} y={s.y} label={p.id} color={colors[p.id]} r={16} />;
      })}

      {/* Owalne obwody klastrów */}
      <ellipse cx={linkScreen(left[0]).x + 20} cy={linkScreen(left[0]).y} rx={48} ry={28} fill="none" stroke="#3b82f6" strokeWidth={1.5} strokeDasharray="4,3" />
      <ellipse cx={linkScreen(right[0]).x} cy={linkScreen(right[1]).y - 20} rx={40} ry={55} fill="none" stroke="#10b981" strokeWidth={1.5} strokeDasharray="4,3" />
      <text x={linkScreen(left[0]).x + 20} y={linkScreen(left[0]).y - 38} textAnchor="middle" fontSize={10} fill="#2563eb" fontWeight="bold">
        {'{A,B}'}
      </text>
      <text x={linkScreen(right[0]).x + 30} y={linkScreen(right[0]).y - 50} fontSize={10} fill="#059669" fontWeight="bold">
        {'{C,D}'}
      </text>

      {state.showPairs &&
        pairs.map(({ a, b, d }) => {
          const sa = linkScreen(a);
          const sb = linkScreen(b);
          const isMin = Math.abs(d - LINK_DIST.single) < 0.01;
          const isMax = Math.abs(d - LINK_DIST.complete) < 0.01;
          const show =
            state.active === 'single'
              ? isMin
              : state.active === 'complete'
                ? isMax
                : true;
          if (!show && state.active !== 'average') return null;
          const hl =
            (state.active === 'single' && isMin) ||
            (state.active === 'complete' && isMax) ||
            state.active === 'average';
          return (
            <g key={`${a.id}-${b.id}`}>
              <line
                x1={sa.x} y1={sa.y} x2={sb.x} y2={sb.y}
                stroke={hl ? '#f59e0b' : '#e2e8f0'}
                strokeWidth={hl ? 2 : 1}
                strokeDasharray={state.active === 'average' ? '3,2' : undefined}
              />
              {hl && (
                <text
                  x={(sa.x + sb.x) / 2}
                  y={(sa.y + sb.y) / 2 - 6}
                  textAnchor="middle"
                  fontSize={9}
                  fill="#b45309"
                  fontWeight="bold"
                >
                  {fmtDist(d)}
                </text>
              )}
            </g>
          );
        })}

      <rect x={370} y={55} width={300} height={200} rx={6} fill="#f8fafc" stroke="#e2e8f0" />
      <text x={520} y={82} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#334155">
        Odległość między {'{A,B}'} a {'{C,D}'}
      </text>

      {(['single', 'complete', 'average'] as LinkageKind[]).map((kind, i) => {
        const labels = { single: 'Single-link (min)', complete: 'Complete-link (max)', average: 'Average-link (śr.)' };
        const vals = { single: LINK_DIST.single, complete: LINK_DIST.complete, average: LINK_DIST.average };
        const active = state.active === kind;
        return (
          <g key={kind}>
            <rect
              x={390} y={100 + i * 48}
              width={260} height={38}
              rx={5}
              fill={active ? '#fef3c7' : '#fff'}
              stroke={active ? '#f59e0b' : '#e2e8f0'}
              strokeWidth={active ? 2 : 1}
            />
            <text x={405} y={124 + i * 48} fontSize={11} fill="#334155" fontWeight={active ? 'bold' : 'normal'}>
              {labels[kind]}: {fmtDist(vals[kind])}
            </text>
          </g>
        );
      })}

      <g transform="translate(390, 260)">
        {state.active === 'single' && <Tex math="d=\min_{x,y}\|x-y\| = 2{,}00" block />}
        {state.active === 'complete' && <Tex math="d=\max_{x,y}\|x-y\| = 4{,}24" block />}
        {state.active === 'average' && <Tex math="d=\frac{1}{4}\sum_{x,y}\|x-y\| = 3{,}21" block />}
      </g>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Czytanie dendrogramu: cięcie → k klastrów
// ═════════════════════════════════════════════════════════════════════════

interface CutState {
  cutHeight: number | null;
  k: number;
  clusterAssignment: Record<string, number>;
}

function assignmentAtCut(cutH: number): Record<string, number> {
  let clusters: string[][] = POINTS.map((p) => [p.id]);
  for (const merge of SINGLE_LINK_MERGES) {
    if (merge.height > cutH) break;
    const leftIds = merge.leftLeaves.map((i) => POINTS[i].id);
    const rightIds = merge.rightLeaves.map((i) => POINTS[i].id);
    let li = clusters.findIndex((c) => leftIds.every((id) => c.includes(id)));
    let ri = clusters.findIndex((c) => rightIds.every((id) => c.includes(id)));
    if (li >= 0 && ri >= 0 && li !== ri) {
      const merged = [...clusters[li], ...clusters[ri]];
      const maxIdx = Math.max(li, ri);
      const minIdx = Math.min(li, ri);
      clusters.splice(maxIdx, 1);
      clusters.splice(minIdx, 1);
      clusters.push(merged);
    }
  }
  const out: Record<string, number> = {};
  clusters.forEach((cl, ci) => {
    for (const id of cl) out[id] = ci;
  });
  return out;
}

function buildCutSteps(): Step<CutState>[] {
  const cut3 = assignmentAtCut(1.0);
  const cut2 = assignmentAtCut(3.0);

  return [
    {
      state: {
        cutHeight: null,
        k: 6,
        clusterAssignment: Object.fromEntries(POINTS.map((p) => [p.id, POINT_INDEX[p.id]])),
      },
      narration:
        'Kompletny dendrogram po aglomeracji 6 punktów. Aby uzyskać podział na k klastrów BEZ ponownego ' +
        'uruchamiania algorytmu, tniemy dendrogram poziomą linią na wybranej wysokości h — każda ' +
        'pionowa gałąź przecięta tą linią to osobne skupienie. Im niżej tniemy, tym więcej klastrów.',
      caption: 'Dendrogram gotowy',
    },
    {
      state: { cutHeight: 1.0, k: 3, clusterAssignment: cut3 },
      narration:
        'Cięcie na wysokości h ≈ 1.0 (poniżej scalenia na 2.81, powyżej wczesnych scalień ~0.85–0.94): ' +
        'dostajemy k = 3 klastry — {A,B}, {C,D} i {E,F}. Widać to na wykresie: trzy kolory. ' +
        'Wysokość cięcia odpowiada „tolerancji" na odległość wewnątrz klastra.',
      caption: 'k = 3',
    },
    {
      state: { cutHeight: 3.0, k: 2, clusterAssignment: cut2 },
      narration:
        'Cięcie wyżej, h ≈ 3.0 (między 2.81 a 3.2): k = 2 klastry — lewa grupa {A,B,E,F} i prawa {C,D}. ' +
        'Jeden parametr h zamienia hierarchię w konkretny podział; to główna zaleta grupowania hierarchicznego ' +
        'nad k-Means (gdzie k trzeba podać z góry).',
      caption: 'k = 2',
    },
    {
      state: { cutHeight: 3.5, k: 1, clusterAssignment: Object.fromEntries(POINTS.map((p) => [p.id, 0])) },
      narration:
        'Cięcie powyżej korzenia (h > 3.2): wszystkie punkty w jednym klastrze (k = 1). Praktycznie ' +
        'wybiera się h analizując „luki" w dendrogramie (duży skok wysokości między kolejnymi ' +
        'scaleniami) albo wymaganą liczbę grup k.',
      caption: 'k = 1',
    },
  ];
}

function renderCut(state: CutState): React.ReactNode {
  const colors: Record<string, string> = {};
  for (const p of POINTS) {
    colors[p.id] = clusterColor(state.clusterAssignment[p.id] ?? 0);
  }

  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Cięcie dendrogramu → k klastrów
      </text>

      <rect x={SCATTER_OX - 8} y={58} width={230} height={200} rx={4} fill="#fafafa" stroke="#e2e8f0" />
      {POINTS.map((p) => {
        const s = ptScreen(p);
        return <ClusterPoint key={p.id} x={s.x} y={s.y} label={p.id} color={colors[p.id]} />;
      })}
      <text x={SCATTER_OX} y={52} fontSize={11} fontWeight="bold" fill="#475569">
        Podział (k = {state.k})
      </text>

      {renderDendrogram(SINGLE_LINK_MERGES.length, null)}

      {state.cutHeight !== null && (
        <DendrogramCutLine
          x1={DEND_X0 - 20}
          x2={DEND_X0 + 5 * DEND_DX + 20}
          y={mergeY(state.cutHeight)}
          label={`h = ${state.cutHeight.toFixed(1)} → k = ${state.k}`}
        />
      )}

      <StateBadgeCut k={state.k} x={580} y={420} />
    </>
  );
}

function StateBadgeCut({ k, x, y }: { k: number; x: number; y: number }) {
  return (
    <g>
      <rect x={x - 40} y={y - 14} width={80} height={28} rx={6} fill="#ede9fe" stroke="#8b5cf6" strokeWidth={1.5} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#6d28d9">
        k = {k}
      </text>
    </g>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 4 — Klątwa wymiarowości
// ═════════════════════════════════════════════════════════════════════════

interface CurseState {
  mode: '1d' | 'highd';
  phase: 'intro' | 'detail' | 'conclude';
}

const QUERY_1D = 0.45;
const POINTS_1D = [0.1, 0.28, 0.52, 0.71, 0.88];

// Precomputed distances in 50D from query [0.5,...,0.5] to 8 random corners-ish points
const HIGH_D_DIM = 50;
const HIGH_D_DISTANCES = [3.12, 3.18, 3.22, 3.15, 3.25, 3.19, 3.21, 3.17];
const HIGH_D_MIN = Math.min(...HIGH_D_DISTANCES);
const HIGH_D_MAX = Math.max(...HIGH_D_DISTANCES);

function buildCurseSteps(): Step<CurseState>[] {
  return [
    {
      state: { mode: '1d', phase: 'intro' },
      narration:
        'Klątwa wymiarowości: w przestrzeniach o bardzo wielu wymiarach intuicja z 2D/3D przestaje ' +
        'działać. Zacznijmy od 1D: punkty na osi, zapytanie (czerwony) szuka najbliższego sąsiada — ' +
        'odległość jest „lokalna", najbliższy punkt wyraźnie wyróżnia się.',
      caption: '1 wymiar',
    },
    {
      state: { mode: '1d', phase: 'detail' },
      narration:
        `W 1D najbliższy sąsiad zapytania (x = ${QUERY_1D}) to punkt przy ${POINTS_1D[2]} — odległość ` +
        `|0.52 − 0.45| = 0.07. Sąsiedzi mają sens: „blisko" znaczy coś innego niż „daleko". Grupowanie ` +
        'i k-NN opierają się na takiej lokalnej strukturze odległości.',
      caption: 'NN w 1D',
    },
    {
      state: { mode: 'highd', phase: 'intro' },
      narration:
        `Przejdźmy do ${HIGH_D_DIM} wymiarów: punkty losowe w hipersześcianie [0,1]^{${HIGH_D_DIM}}. ` +
        'Narysujmy odległości euklidesowe od punktu zapytania do kilku losowych punktów — zauważ, ' +
        'że wszystkie są PODOBNE, bez wyraźnego „najbliższego".',
      caption: `${HIGH_D_DIM} wymiarów`,
    },
    {
      state: { mode: 'highd', phase: 'detail' },
      narration:
        `W ${HIGH_D_DIM}D odległości skupiają się w wąskim przedziale: min ≈ ${HIGH_D_MIN.toFixed(2)}, ` +
        `max ≈ ${HIGH_D_MAX.toFixed(2)} — stosunek max/min jest bliski 1. To koncentracja odległości: ` +
        'w wysokim D prawie każdy punkt jest „tak samo daleko" od każdego innego. Najbliższy sąsiad ' +
        'przestaje być znacząco bliższy niż najdalszy — k-NN i hierarchiczne grupowanie tracą dyskryminację.',
      caption: 'Koncentracja',
    },
    {
      state: { mode: 'highd', phase: 'conclude' },
      narration:
        'Dlatego przed klastrowaniem w wysokiej wymiarowości stosuje się redukcję wymiarów (PCA) lub ' +
        'selekcję cech — inaczej odległość euklidesowa przestaje oddawać „podobieństwo". To nie znaczy, ' +
        'że algorytm jest zły — geometria przestrzeni się zmienia: wolumen koncentruje się na powłoce ' +
        'hipersfery, a nie w środku.',
      caption: 'Konsekwencje',
    },
  ];
}

function renderCurse(state: CurseState): React.ReactNode {
  if (state.mode === '1d') {
    const lineY = 220;
    const lineX1 = 80;
    const lineX2 = 620;
    const toX = (v: number) => lineX1 + v * (lineX2 - lineX1);
    const nearest = POINTS_1D.reduce((best, p) =>
      Math.abs(p - QUERY_1D) < Math.abs(best - QUERY_1D) ? p : best,
    );

    return (
      <>
        <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
          Klątwa wymiarowości — 1 wymiar
        </text>
        <line x1={lineX1} y1={lineY} x2={lineX2} y2={lineY} stroke="#cbd5e1" strokeWidth={2} />
        {POINTS_1D.map((v, i) => (
          <ClusterPoint key={i} x={toX(v)} y={lineY} label={String(i + 1)} color="#3b82f6" r={12} highlight={v === nearest && state.phase === 'detail'} />
        ))}
        <ClusterPoint x={toX(QUERY_1D)} y={lineY - 50} label="?" color="#ef4444" r={14} highlight />
        <line x1={toX(QUERY_1D)} y1={lineY - 36} x2={toX(QUERY_1D)} y2={lineY - 14} stroke="#ef4444" strokeWidth={1.5} strokeDasharray="3,2" />
        <text x={toX(QUERY_1D)} y={lineY + 30} textAnchor="middle" fontSize={10} fill="#64748b">
          zapytanie x = {QUERY_1D}
        </text>
        {state.phase === 'detail' && (
          <>
            <line x1={toX(QUERY_1D)} y1={lineY - 50} x2={toX(nearest)} y2={lineY - 14} stroke="#f59e0b" strokeWidth={2} />
            <text x={350} y={320} textAnchor="middle" fontSize={12} fill="#b45309" fontWeight="bold">
              Najbliższy: odległość = {Math.abs(nearest - QUERY_1D).toFixed(2)}
            </text>
          </>
        )}
        <g transform="translate(120, 360)">
          <Tex math="d(x,x') = |x - x'| \quad \Rightarrow \quad \text{jasna hierarchia odległości}" block />
        </g>
      </>
    );
  }

  const barW = 42;
  const barMaxH = 120;
  const ox = 120;
  const oy = 300;
  const range = HIGH_D_MAX - HIGH_D_MIN || 1;

  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Klątwa wymiarowości — {HIGH_D_DIM} wymiarów
      </text>
      <text x={350} y={48} textAnchor="middle" fontSize={11} fill="#64748b">
        Odległości euklidesowe od punktu zapytania do losowych punktów w [0,1]
        <sup>{HIGH_D_DIM}</sup>
      </text>

      {HIGH_D_DISTANCES.map((d, i) => {
        const h = ((d - HIGH_D_MIN + 0.05) / (range + 0.1)) * barMaxH;
        return (
          <g key={i}>
            <motion.rect
              x={ox + i * (barW + 12)}
              y={oy - h}
              width={barW}
              height={h}
              rx={4}
              animate={{ fill: '#94a3b8' }}
            />
            <text x={ox + i * (barW + 12) + barW / 2} y={oy + 14} textAnchor="middle" fontSize={9} fill="#64748b">
              p{i + 1}
            </text>
            <text x={ox + i * (barW + 12) + barW / 2} y={oy - h - 6} textAnchor="middle" fontSize={9} fill="#475569">
              {d.toFixed(2)}
            </text>
          </g>
        );
      })}

      <line x1={ox - 10} y1={oy - barMaxH} x2={ox + 8 * (barW + 12)} y2={oy - barMaxH} stroke="#ef4444" strokeWidth={1} strokeDasharray="4,3" />
      <text x={ox + 8 * (barW + 12) + 8} y={oy - barMaxH + 4} fontSize={9} fill="#b91c1c">
        max − min ≈ {(HIGH_D_MAX - HIGH_D_MIN).toFixed(2)}
      </text>

      <g transform="translate(80, 340)">
        <Tex
          math={`\\text{w } ${HIGH_D_DIM}\\text{D: } \\frac{d_{\\max}}{d_{\\min}} \\approx ${(HIGH_D_MAX / HIGH_D_MIN).toFixed(2)} \\;\\Rightarrow\\; \\text{brak wyraźnego NN}`}
          block
        />
      </g>

      {state.phase === 'conclude' && (
        <text x={350} y={400} textAnchor="middle" fontSize={11} fill="#334155">
          Rozwiązania: redukcja wymiarów (PCA), selekcja cech, inne metryki odległości
        </text>
      )}
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Grupowanie hierarchiczne aglomeracyjne to metoda uczenia nienadzorowanego, która buduje hierarchię
      skupień przez wielokrotne scalanie najbliższych klastrów. Wynikiem jest dendrogram — drzewo, w którym
      wysokość gałęzi oznacza odległość, przy której dwa poddrzewa zostały połączone. W przeciwieństwie do
      k-Means nie trzeba z góry podawać liczby klastrów k; wybiera się ją przez „cięcie" dendrogramu.
    </p>

    <h3>Algorytm aglomeracyjny</h3>
    <ol>
      <li>Każdy punkt = osobny klaster.</li>
      <li>Znajdź parę klastrów o najmniejszej odległości (wg wybranego kryterium łączenia).</li>
      <li>Scal je w jeden klaster; zapisz wysokość scalenia w dendrogramie.</li>
      <li>Powtarzaj, aż zostanie jeden klaster.</li>
    </ol>
    <p>
      Złożoność naiwna: <Tex math="O(n^3)" /> czasu, <Tex math="O(n^2)" /> pamięci na macierz odległości
      (dla <Tex math="n" /> punktów). Optymalizacje (np. struktury priorytetowe) mogą to poprawić.
    </p>

    <h3>Kryteria łączenia (linkage)</h3>
    <ul>
      <li>
        <strong>Single-link</strong> — minimum odległości między dowolną parą punktów z klastrów; podatny
        na „łańcuchy", ale wykrywa nieregularne kształty.
      </li>
      <li>
        <strong>Complete-link</strong> — maksimum odległości między parami punktów; daje zwarte klastry,
        wrażliwy na outliers.
      </li>
      <li>
        <strong>Average-link</strong> — średnia ze wszystkich par; kompromis między powyższymi.
      </li>
    </ul>
    <Tex math="d_{\text{single}}(C_1,C_2)=\min_{x\in C_1,y\in C_2}\|x-y\|" block />
    <Tex math="d_{\text{complete}}(C_1,C_2)=\max_{x\in C_1,y\in C_2}\|x-y\|" block />

    <h3>Czytanie dendrogramu</h3>
    <p>
      Pozioma linia na wysokości <Tex math="h" /> przecina dendrogram — każda pionowa gałąź poniżej cięcia to
      osobny klaster. Im wyżej tniemy, tym mniej klastrów. Duże „luki" między kolejnymi wysokościami scalenia
      sugerują naturalną liczbę grup.
    </p>

    <h3>Klątwa wymiarowości</h3>
    <p>
      W przestrzeniach o wysokim wymiarze <Tex math="D" /> odległości między losowymi punktami koncentrują się
      w wąskim przedziale — najbliższy i najdalszy sąsiad stają się podobnie odlegli. Stąd metryki oparte na
      odległości euklidesowej (k-NN, hierarchiczne grupowanie, k-Means) tracą dyskryminację. Intuicja:
    </p>
    <Tex
      math="\lim_{D\to\infty} \frac{\operatorname{Var}(\|x-y\|)}{\mathbb{E}[\|x-y\|]^2} \to 0"
      block
    />
    <p>
      Praktycznie: redukcja wymiarów (PCA), selekcja cech lub inne metryki podobieństwa przed klastrowaniem.
    </p>

    <h3>Nowy materiał</h3>
    <p>
      Ten temat nie pojawił się w recall — traktuj go jako świeże wprowadzenie. Kluczowe: dendrogram to
      pełna historia scalenia; linkage zmienia wynik; klątwa wymiarowości wyjaśnia, dlaczego klastrowanie
      „po odległości" bywa mało sensowne w wielu wymiarach.
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '07',
    slug: '07-grupowanie-hierarchiczne',
    title: 'Grupowanie hierarchiczne i klątwa wymiarowości',
    category: 'uczenie-klasyczne',
    summary:
      'Aglomeracyjne budowanie dendrogramu krok po kroku, porównanie kryteriów łączenia, cięcie na k klastrów ' +
      'oraz intuicja klątwy wymiarowości dla odległości w wysokim D.',
  },

  theory,

  scenarios: [
    {
      id: 'agglomerative',
      title: '1. Grupowanie aglomeracyjne',
      description: '6 punktów w 2D — macierz odległości, scalanie najbliższej pary, dendrogram rośnie krok po kroku.',
      build: buildAggloSteps,
      render: (state: AggloState) => renderAgglo(state),
    },
    {
      id: 'linkage',
      title: '2. Kryteria łączenia',
      description: 'Single-link vs complete-link vs average-link na tym samym przykładzie — różne odległości scalenia.',
      build: buildLinkageSteps,
      render: (state: LinkageState) => renderLinkage(state),
    },
    {
      id: 'dendrogram-cut',
      title: '3. Czytanie dendrogramu',
      description: 'Cięcie na wysokości h daje k = 3 lub k = 2 klastry bez ponownego uruchamiania algorytmu.',
      build: buildCutSteps,
      render: (state: CutState) => renderCut(state),
    },
    {
      id: 'curse-dimensionality',
      title: '4. Klątwa wymiarowości',
      description: 'W 1D najbliższy sąsiad ma sens; w wysokim D wszystkie odległości się zlewają.',
      build: buildCurseSteps,
      render: (state: CurseState) => renderCurse(state),
    },
  ],
};

export default module;

void motion;

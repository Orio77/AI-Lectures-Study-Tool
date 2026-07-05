import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { Legend } from '../../sim/primitives/Legend';
import { GameTreeNode, type GameTreeNodeStatus } from '../../sim/primitives/GameTreeNode';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNE DRZEWO GRY dla obu scenariuszy (ta sama struktura, te same wartości
// liści) — dzięki temu Scenariusz 1 (minimax bez obcinania) i Scenariusz 2
// (alfa-beta) dają IDENTYCZNY wynik końcowy (7), ale drugi robi to badając
// wyraźnie mniej węzłów. To jest cały sens zestawienia: ten sam wynik,
// mniej pracy, bo część gałęzi jest prowizorycznie nieistotna.
//
// Poziomy:
//   L0: A (MAX, korzeń)
//   L1: B, C, D (MIN)
//   L2: B1,B2 / C1,C2 / D1,D2 (MAX)
//   L3: liście (wartości statycznej funkcji oceniającej)
//
// Wartości liści dobrane ręcznie tak, by w alfa-beta wystąpiły WSZYSTKIE
// trzy sytuacje: cięcie w połowie brata (B2), cięcie całego poddrzewa nigdy
// nie odwiedzonego (C2), i drugie cięcie w połowie brata (D2).
// ═════════════════════════════════════════════════════════════════════════

interface LeafDef {
  id: string;
  parent: string; // L2 node id
  value: number;
  x: number;
  y: number;
}

interface L2Def {
  id: string;
  parent: string; // L1 node id
  x: number;
  y: number;
  leaves: [string, string];
}

interface L1Def {
  id: string;
  x: number;
  y: number;
  children: [string, string];
}

const ROOT = { id: 'A', x: 350, y: 55 };

const L1: L1Def[] = [
  { id: 'B', x: 140, y: 140, children: ['B1', 'B2'] },
  { id: 'C', x: 350, y: 140, children: ['C1', 'C2'] },
  { id: 'D', x: 560, y: 140, children: ['D1', 'D2'] },
];

const L2: L2Def[] = [
  { id: 'B1', parent: 'B', x: 90, y: 235, leaves: ['b1L', 'b1R'] },
  { id: 'B2', parent: 'B', x: 190, y: 235, leaves: ['b2L', 'b2R'] },
  { id: 'C1', parent: 'C', x: 300, y: 235, leaves: ['c1L', 'c1R'] },
  { id: 'C2', parent: 'C', x: 400, y: 235, leaves: ['c2L', 'c2R'] },
  { id: 'D1', parent: 'D', x: 510, y: 235, leaves: ['d1L', 'd1R'] },
  { id: 'D2', parent: 'D', x: 610, y: 235, leaves: ['d2L', 'd2R'] },
];

const LEAVES: LeafDef[] = [
  { id: 'b1L', parent: 'B1', value: 3, x: 65, y: 340 },
  { id: 'b1R', parent: 'B1', value: 5, x: 115, y: 340 },
  { id: 'b2L', parent: 'B2', value: 6, x: 165, y: 340 },
  { id: 'b2R', parent: 'B2', value: 9, x: 215, y: 340 },
  { id: 'c1L', parent: 'C1', value: 1, x: 275, y: 340 },
  { id: 'c1R', parent: 'C1', value: 2, x: 325, y: 340 },
  { id: 'c2L', parent: 'C2', value: 0, x: 375, y: 340 },
  { id: 'c2R', parent: 'C2', value: -1, x: 425, y: 340 },
  { id: 'd1L', parent: 'D1', value: 7, x: 485, y: 340 },
  { id: 'd1R', parent: 'D1', value: 4, x: 535, y: 340 },
  { id: 'd2L', parent: 'D2', value: 8, x: 585, y: 340 },
  { id: 'd2R', parent: 'D2', value: 8, x: 635, y: 340 },
];

const ALL_L1_IDS = L1.map((n) => n.id);
const ALL_L2_IDS = L2.map((n) => n.id);
const ALL_LEAF_IDS = LEAVES.map((n) => n.id);

function leafById(id: string): LeafDef {
  const l = LEAVES.find((x) => x.id === id)!;
  return l;
}
function l2ById(id: string): L2Def {
  return L2.find((x) => x.id === id)!;
}
function l1ById(id: string): L1Def {
  return L1.find((x) => x.id === id)!;
}

// Statyczne pozycje wszystkich krawędzi drzewa (rysowane raz, niezależnie od stanu)
function treeEdges(): Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> {
  const edges: Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> = [];
  for (const n of L1) {
    edges.push({ x1: ROOT.x, y1: ROOT.y, x2: n.x, y2: n.y, key: `A-${n.id}` });
  }
  for (const n of L2) {
    const parent = l1ById(n.parent);
    edges.push({ x1: parent.x, y1: parent.y, x2: n.x, y2: n.y, key: `${parent.id}-${n.id}` });
  }
  for (const leaf of LEAVES) {
    const parent = l2ById(leaf.parent);
    edges.push({ x1: parent.x, y1: parent.y, x2: leaf.x, y2: leaf.y, key: `${parent.id}-${leaf.id}` });
  }
  return edges;
}
const TREE_EDGES = treeEdges();

const LEGEND_ITEMS = [
  { color: '#10b981', label: 'Zbadane (ma pełną wartość)' },
  { color: '#ef4444', label: 'Obcięte w trakcie (wartość częściowa, porzucone)' },
  { color: '#e2e8f0', label: 'Nigdy nie odwiedzone (brak wartości)' },
  { color: '#3b82f6', label: 'Aktualnie przetwarzane' },
];

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Minimax bez obcinania: pełne, wyczerpujące przeszukiwanie
// ═════════════════════════════════════════════════════════════════════════

interface PlainState {
  // status i wartość KAŻDEGO węzła drzewa (pełny snapshot całej sceny)
  status: Record<string, GameTreeNodeStatus>;
  value: Record<string, number | undefined>;
  activeId: string | null;
}

function emptyStatusMap(): Record<string, GameTreeNodeStatus> {
  const m: Record<string, GameTreeNodeStatus> = {};
  m['A'] = 'unvisited';
  for (const id of ALL_L1_IDS) m[id] = 'unvisited';
  for (const id of ALL_L2_IDS) m[id] = 'unvisited';
  for (const id of ALL_LEAF_IDS) m[id] = 'unvisited';
  return m;
}
function emptyValueMap(): Record<string, number | undefined> {
  const m: Record<string, number | undefined> = {};
  for (const id of ['A', ...ALL_L1_IDS, ...ALL_L2_IDS, ...ALL_LEAF_IDS]) m[id] = undefined;
  return m;
}

function buildPlainMinimaxSteps(): Step<PlainState>[] {
  const steps: Step<PlainState>[] = [];
  const status = emptyStatusMap();
  const value = emptyValueMap();

  const push = (narration: string, caption: string, activeId: string | null) => {
    steps.push({
      state: { status: { ...status }, value: { ...value }, activeId },
      narration,
      caption,
    });
  };

  push(
    'Start: drzewo gry ma 4 poziomy — korzeń A (MAX) wybiera między trzema wariantami B, C, D ' +
      '(węzły MIN, bo to ruch przeciwnika), każdy z nich ma dwóch następców MAX, a ci mają po dwa liście. ' +
      'W tym scenariuszu algorytm minimax NIE obcina niczego — zbada dosłownie każdy liść, żeby A mógł ' +
      'wybrać najlepszy ruch mając pełną wiedzę o całym drzewie.',
    'Start',
    null,
  );

  // Odwiedzamy poddrzewa w kolejności B, C, D; w każdym: L2-lewy, jego liście, L2-prawy, jego liście.
  for (const l1 of L1) {
    for (const l2id of l1.children) {
      const l2 = l2ById(l2id);
      status[l2.id] = 'active';
      push(
        `Wchodzimy do węzła ${l2.id} (MAX) — to następca gracza MIN w węźle ${l1.id}. Bez obcinania ` +
          `algorytm zawsze schodzi do liści, niezależnie od tego, co już wie z innych gałęzi.`,
        `${l2.id}: wejście`,
        l2.id,
      );

      let best: number | undefined = undefined;
      for (const leafId of l2.leaves) {
        const leaf = leafById(leafId);
        status[leaf.id] = 'evaluated';
        value[leaf.id] = leaf.value;
        best = best === undefined ? leaf.value : Math.max(best, leaf.value);
        push(
          `Liść ${leaf.id} ma wartość ${leaf.value} (wynik statycznej funkcji oceniającej dla tej pozycji). ` +
            `${l2.id} to węzeł MAX, więc zapamiętuje na razie najlepszą (największą) wartość spośród ` +
            `dotychczas zbadanych dzieci: ${best}.`,
          `${l2.id} ← liść ${leaf.id}=${leaf.value}`,
          l2.id,
        );
      }
      status[l2.id] = 'evaluated';
      value[l2.id] = best;
      push(
        `Węzeł ${l2.id} zbadał OBIE swoje gałęzie i ustala ostateczną wartość ${best} = max(${l2.leaves
          .map((id) => leafById(id).value)
          .join(', ')}). Bez obcinania nie ma żadnego powodu, by pominąć któregolwiek z liści — ` +
          `algorytm nie ma jeszcze żadnej informacji, która pozwoliłaby uznać drugi liść za niepotrzebny.`,
        `${l2.id}=${best}`,
        l2.id,
      );
    }

    status[l1.id] = 'active';
    const childVals = l1.children.map((id) => value[id] as number);
    const minVal = Math.min(...childVals);
    status[l1.id] = 'evaluated';
    value[l1.id] = minVal;
    push(
      `Węzeł ${l1.id} (MIN, ruch przeciwnika) ma teraz wartości obu swoich następców: ` +
        `${l1.children.map((id) => `${id}=${value[id]}`).join(', ')}. MIN wybiera NAJMNIEJSZĄ z nich, ` +
        `bo przeciwnik minimalizuje nasz zysk: ${l1.id} = min(${childVals.join(', ')}) = ${minVal}.`,
      `${l1.id}=${minVal}`,
      l1.id,
    );
  }

  status['A'] = 'active';
  const rootVals = ALL_L1_IDS.map((id) => value[id] as number);
  const rootBest = Math.max(...rootVals);
  status['A'] = 'evaluated';
  value['A'] = rootBest;
  push(
    `Korzeń A (MAX) zna teraz wartości wszystkich trzech wariantów: B=${value['B']}, C=${value['C']}, ` +
      `D=${value['D']}. Wybiera największą: A = max(${rootVals.join(', ')}) = ${rootBest} — czyli ruch ` +
      `prowadzący do gałęzi D. Żeby dojść do tego wniosku, algorytm musiał zbadać WSZYSTKIE 12 liści ` +
      `drzewa — to jest koszt „zobaczenia wszystkiego". W następnym scenariuszu ten sam wynik (7) ` +
      `zostanie osiągnięty przy zbadaniu wyraźnie mniejszej liczby liści.`,
    `A = ${rootBest}`,
    'A',
  );

  return steps;
}

function renderPlainMinimax(state: PlainState): React.ReactNode {
  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Minimax bez obcinania — pełne przeszukiwanie
      </text>

      {TREE_EDGES.map((e) => (
        <line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="#cbd5e1" strokeWidth={1.5} />
      ))}

      <GameTreeNode x={ROOT.x} y={ROOT.y} player="MAX" label="A" status={state.status['A']} value={state.value['A']} />
      {L1.map((n) => (
        <GameTreeNode key={n.id} x={n.x} y={n.y} player="MIN" label={n.id} status={state.status[n.id]} value={state.value[n.id]} />
      ))}
      {L2.map((n) => (
        <GameTreeNode key={n.id} x={n.x} y={n.y} player="MAX" label={n.id} status={state.status[n.id]} value={state.value[n.id]} />
      ))}
      {LEAVES.map((n) => (
        <GameTreeNode key={n.id} x={n.x} y={n.y} player="LEAF" label={n.id} status={state.status[n.id]} value={state.value[n.id]} r={16} />
      ))}

      <Legend
        x={10} y={385}
        items={[
          { color: '#10b981', label: 'Zbadane (ma wartość)' },
          { color: '#3b82f6', label: 'Aktualnie przetwarzane' },
          { color: '#e2e8f0', label: 'Jeszcze nie odwiedzone' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Alfa-beta: to samo drzewo, obcinanie włączone
// ═════════════════════════════════════════════════════════════════════════

interface AlphaBetaState {
  status: Record<string, GameTreeNodeStatus>;
  value: Record<string, number | undefined>;
  alpha: Record<string, number | undefined>; // alfa AKTUALNIE obowiązujące w danym węźle (dla L1/L2/A)
  beta: Record<string, number | undefined>;  // beta AKTUALNIE obowiązujące w danym węźle
  activeId: string | null;
}

function emptyABMaps() {
  const alpha: Record<string, number | undefined> = {};
  const beta: Record<string, number | undefined> = {};
  for (const id of ['A', ...ALL_L1_IDS, ...ALL_L2_IDS]) {
    alpha[id] = undefined;
    beta[id] = undefined;
  }
  return { alpha, beta };
}

function buildAlphaBetaSteps(): Step<AlphaBetaState>[] {
  const steps: Step<AlphaBetaState>[] = [];
  const status = emptyStatusMap();
  const value = emptyValueMap();
  const { alpha, beta } = emptyABMaps();

  const push = (narration: string, caption: string, activeId: string | null) => {
    steps.push({
      state: {
        status: { ...status },
        value: { ...value },
        alpha: { ...alpha },
        beta: { ...beta },
        activeId,
      },
      narration,
      caption,
    });
  };

  push(
    'To samo drzewo, te same wartości liści co w poprzednim scenariuszu — jedyna różnica to włączone ' +
      'obcinanie alfa-beta. Każdy węzeł MAX śledzi α (najlepszą wartość, jaką MAX może już sobie ' +
      'zagwarantować gdzieś w drzewie), każdy węzeł MIN śledzi β (najlepszą wartość, jaką MIN może już ' +
      'sobie zagwarantować). Na starcie α=−∞ i β=+∞ — nic jeszcze nie ograniczono.',
    'Start (α=−∞, β=+∞)',
    null,
  );

  // Korzeń startuje z α=-∞, β=+∞
  alpha['A'] = -Infinity;
  beta['A'] = Infinity;

  for (let bi = 0; bi < L1.length; bi++) {
    const l1 = L1[bi];
    // MIN dziedziczy α od rodzica (A), startuje z własnym β=+∞
    alpha[l1.id] = alpha['A'];
    beta[l1.id] = Infinity;
    status[l1.id] = 'active';
    push(
      `Wchodzimy do ${l1.id} (MIN). Dziedziczy α=${fmtNum(alpha[l1.id])} po rodzicu A (to wciąż najlepsza ` +
        `wartość, jaką MAX ma gdzieś zagwarantowaną) i startuje z własnym β=+∞ (jeszcze nic nie ogranicza ` +
        `tego, ile MIN może tu „wynegocjować" w dół).`,
      `${l1.id}: wejście (α=${fmtNum(alpha[l1.id])}, β=+∞)`,
      l1.id,
    );

    let minSoFar: number | undefined = undefined;
    let cutoffHappened = false;

    for (let ci = 0; ci < l1.children.length; ci++) {
      const l2id = l1.children[ci];
      const l2 = l2ById(l2id);

      if (cutoffHappened) {
        // ten L2-węzeł i jego liście NIGDY nie są odwiedzane
        push(
          `Węzeł ${l2.id} (i oba jego liście) NIGDY nie zostają odwiedzone. Nie chodzi o to, że ich wartość ` +
            `jest zła — algorytm w ogóle tam nie zagląda, bo ${l1.id} już wie (patrz poprzedni krok), że ` +
            `dalsze przeszukiwanie nie może zmienić decyzji w korzeniu. To jest różnica względem ` +
            `„obciętego w trakcie": tu nie ma nawet częściowej wartości — węzeł zostaje całkowicie pusty.`,
          `${l2.id}: pominięte (nigdy nie odwiedzone)`,
          l1.id,
        );
        continue;
      }

      // Wejście do L2 (MAX): dziedziczy α od L1 (MIN-rodzica) i β od L1
      alpha[l2.id] = alpha[l1.id];
      beta[l2.id] = beta[l1.id];
      status[l2.id] = 'active';
      push(
        `Wchodzimy do ${l2.id} (MAX), następcy ${l1.id}. Dziedziczy aktualne granice: α=${fmtNum(
          alpha[l2.id],
        )}, β=${fmtNum(beta[l2.id])}. Dopóki α < β, przedział „wciąż ma sens" jest otwarty i trzeba szukać dalej.`,
        `${l2.id}: wejście (α=${fmtNum(alpha[l2.id])}, β=${fmtNum(beta[l2.id])})`,
        l2.id,
      );

      let maxSoFar: number | undefined = undefined;
      let l2Pruned = false;

      for (let li = 0; li < l2.leaves.length; li++) {
        const leafId = l2.leaves[li];
        const leaf = leafById(leafId);

        if (l2Pruned) {
          push(
            `Liść ${leaf.id} NIGDY nie zostaje sprawdzony — jego rodzic ${l2.id} już przerwał przeszukiwanie ` +
              `w poprzednim kroku (patrz uzasadnienie tam). Nie znamy jego wartości i nie musimy jej znać.`,
            `${leaf.id}: pominięty`,
            l2.id,
          );
          continue;
        }

        status[leaf.id] = 'evaluated';
        value[leaf.id] = leaf.value;
        maxSoFar = maxSoFar === undefined ? leaf.value : Math.max(maxSoFar, leaf.value);
        const oldAlpha = alpha[l2.id]!;
        alpha[l2.id] = Math.max(oldAlpha, maxSoFar);
        const raised = alpha[l2.id]! > oldAlpha;
        push(
          `Liść ${leaf.id}=${leaf.value}. ${l2.id} to węzeł MAX, więc aktualizuje α: ` +
            `α ← max(${fmtNum(oldAlpha)}, ${maxSoFar}) = ${fmtNum(alpha[l2.id])}` +
            `${raised ? ` — α w tym węźle właśnie wzrosło, bo znaleziono lepszą (dla MAX) wartość niż dotąd.` : ` (bez zmiany, bo ${maxSoFar} nie poprawia dotychczasowego α).`}`,
          `${l2.id}: α←max(α,${leaf.value})=${fmtNum(alpha[l2.id])}`,
          l2.id,
        );

        if (alpha[l2.id]! >= beta[l2.id]!) {
          // CIĘCIE w L2: pozostałe liście tego węzła są pruned
          l2Pruned = true;
          push(
            `Cięcie w ${l2.id}: α=${fmtNum(alpha[l2.id])} ≥ β=${fmtNum(beta[l2.id])}. Co to znaczy: β=${fmtNum(
              beta[l2.id],
            )} pochodzi od rodzica ${l1.id} (MIN) i mówi „MIN ma gdzie indziej opcję dającą co najwyżej ${fmtNum(
              beta[l2.id],
            )}, więc nie zgodzi się tu na nic gorszego dla siebie niż ${fmtNum(beta[l2.id])}". Skoro ${l2.id} ` +
              `(MAX) już znalazł dziecko o wartości ${maxSoFar} ≥ ${fmtNum(beta[l2.id])}, to MAX w tym węźle ` +
              `zagwarantuje sobie PRZYNAJMNIEJ ${maxSoFar} — a to już jest na tyle dobre (dla MAX) albo na ` +
              `tyle złe (dla MIN), że MIN NIGDY nie wybierze wejścia w ${l2.id}, mając gdzie indziej ${fmtNum(
                beta[l2.id],
              )}. Dlatego sprawdzanie pozostałych dzieci ${l2.id} jest bezcelowe: niezależnie od ich wartości, ` +
              `${l2.id} zwróci coś ≥ ${maxSoFar} ≥ β, co MIN i tak odrzuci. Reszta gałęzi ${l2.id} zostaje obcięta.`,
            `CIĘCIE w ${l2.id} (α≥β)`,
            l2.id,
          );
        }
      }

      status[l2.id] = l2Pruned ? 'pruned' : 'evaluated';
      value[l2.id] = maxSoFar;
      minSoFar = minSoFar === undefined ? maxSoFar! : Math.min(minSoFar, maxSoFar!);
      const oldBeta = beta[l1.id]!;
      beta[l1.id] = Math.min(oldBeta, minSoFar);
      const lowered = beta[l1.id]! < oldBeta;
      push(
        `${l1.id} (MIN) otrzymuje wynik z ${l2.id}: ${maxSoFar}${l2Pruned ? ' (wartość częściowa — gałąź obcięta, ale to i tak dolna granica tego, co MAX by tu uzyskał)' : ''}. ` +
          `MIN aktualizuje β: β ← min(${fmtNum(oldBeta)}, ${minSoFar}) = ${fmtNum(beta[l1.id])}` +
          `${lowered ? ` — β w ${l1.id} właśnie się obniżyło, bo MIN znalazł opcję lepszą dla siebie (mniejszą) niż dotąd.` : ' (bez zmiany).'}`,
        `${l1.id}: β←min(β,${maxSoFar})=${fmtNum(beta[l1.id])}`,
        l1.id,
      );

      if (alpha[l1.id]! >= beta[l1.id]!) {
        cutoffHappened = true;
        push(
          `Cięcie w ${l1.id}: α=${fmtNum(alpha[l1.id])} ≥ β=${fmtNum(beta[l1.id])}. Co to znaczy: α=${fmtNum(
            alpha[l1.id],
          )} pochodzi od rodzica A (MAX) i mówi „MAX ma gdzie indziej (w innej gałęzi korzenia) opcję dającą ` +
            `przynajmniej ${fmtNum(alpha[l1.id])}, więc nigdy nie wybierze niczego gorszego". ${l1.id} (MIN) ` +
            `właśnie ustalił, że może dać MAX-owi co najwyżej ${fmtNum(beta[l1.id])} ≤ ${fmtNum(alpha[l1.id])} — ` +
            `czyli ta cała gałąź ${l1.id} jest z punktu widzenia A NIE LEPSZA niż to, co A już ma zagwarantowane. ` +
            `Nieważne, jaką wartość miałoby pozostałe, jeszcze niezbadane dziecko ${l1.id} — nie może ono ` +
            `podnieść β powyżej tego, co MIN i tak wybierze, więc A nigdy nie zejdzie do tej gałęzi. Pozostałe ` +
            `poddrzewo ${l1.id} zostaje odcięte, i to jeszcze ZANIM ktokolwiek do niego wszedł.`,
          `CIĘCIE w ${l1.id} (α≥β) — reszta poddrzewa nigdy nie odwiedzona`,
          l1.id,
        );
      }
    }

    status[l1.id] = cutoffHappened ? 'pruned' : 'evaluated';
    value[l1.id] = minSoFar;
    const oldAlphaRoot = alpha['A']!;
    alpha['A'] = Math.max(oldAlphaRoot, minSoFar!);
    const raisedRoot = alpha['A']! > oldAlphaRoot;
    status['A'] = 'active';
    push(
      `A (MAX) otrzymuje wynik z ${l1.id}: ${minSoFar}. A aktualizuje swoje α: α ← max(${fmtNum(
        oldAlphaRoot,
      )}, ${minSoFar}) = ${fmtNum(alpha['A'])}` +
        `${raisedRoot ? ` — to nowa, wyższa dolna granica: A wie już, że może osiągnąć przynajmniej ${fmtNum(alpha['A'])}, i to α zostanie przekazane w dół do KOLEJNEJ gałęzi korzenia (jeśli jakaś jeszcze zostanie), więc od razu przycina jej mniej obiecujące poddrzewa.` : ' (bez zmiany, ta gałąź nie poprawiła najlepszego dotychczasowego wyniku A).'}`,
      `A: α←max(α,${minSoFar})=${fmtNum(alpha['A'])}`,
      'A',
    );
  }

  status['A'] = 'evaluated';
  value['A'] = alpha['A'];
  push(
    `Wszystkie trzy gałęzie korzenia zostały rozpatrzone (nie wszystkie w pełni!). A = ${value['A']} — ` +
      `DOKŁADNIE ten sam wynik co w scenariuszu bez obcinania. Alfa-beta nigdy nie zmienia ostatecznej ` +
      `decyzji, tylko unika sprawdzania gałęzi, które i tak nie mogłyby jej zmienić. W tym drzewie ` +
      `pominięto całkowicie poddrzewo C2 (nigdy nie odwiedzone) i przedwcześnie przerwano B2 oraz D2 ` +
      `(obcięte w trakcie, z częściową wartością) — a mimo to wynik jest identyczny jak przy zbadaniu ` +
      `wszystkich 12 liści.`,
    `A = ${value['A']} (ten sam wynik, mniej pracy)`,
    'A',
  );

  return steps;
}

function fmtNum(n: number | undefined): string {
  if (n === undefined) return '?';
  if (n === Infinity) return '+∞';
  if (n === -Infinity) return '−∞';
  return String(n);
}

function renderAlphaBeta(state: AlphaBetaState): React.ReactNode {
  return (
    <>
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Alfa-beta — to samo drzewo, z obcinaniem
      </text>

      {TREE_EDGES.map((e) => (
        <line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="#cbd5e1" strokeWidth={1.5} />
      ))}

      <GameTreeNode
        x={ROOT.x} y={ROOT.y} player="MAX" label="A"
        status={state.status['A']} value={state.value['A']}
        alpha={state.alpha['A']} beta={state.beta['A']}
      />
      {L1.map((n) => (
        <GameTreeNode
          key={n.id} x={n.x} y={n.y} player="MIN" label={n.id}
          status={state.status[n.id]} value={state.value[n.id]}
          alpha={state.alpha[n.id]} beta={state.beta[n.id]}
        />
      ))}
      {L2.map((n) => (
        <GameTreeNode
          key={n.id} x={n.x} y={n.y} player="MAX" label={n.id}
          status={state.status[n.id]} value={state.value[n.id]}
          alpha={state.alpha[n.id]} beta={state.beta[n.id]}
        />
      ))}
      {LEAVES.map((n) => (
        <GameTreeNode key={n.id} x={n.x} y={n.y} player="LEAF" label={n.id} status={state.status[n.id]} value={state.value[n.id]} r={16} />
      ))}

      <Legend x={10} y={400} items={LEGEND_ITEMS} />
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Minimax to algorytm wyboru ruchu w grach dwuosobowych o sumie zerowej (jeden gracz — MAX — maksymalizuje
      wynik, drugi — MIN — go minimalizuje). Drzewo gry na przemian ma węzły MAX i MIN, licząc od korzenia.
      Alfa-beta to NIE inny algorytm — to modyfikacja minimax, która daje DOKŁADNIE ten sam wynik, ale pomija
      fragmenty drzewa, które prowizorycznie nie mogą wpłynąć na ostateczną decyzję.
    </p>

    <h3>Węzły MAX i MIN</h3>
    <p>
      Węzeł MAX wybiera spośród swoich dzieci wartość maksymalną (to ruch „naszego" gracza — algorytm
      działa w jego imieniu). Węzeł MIN wybiera wartość minimalną (to ruch przeciwnika, który stara się
      zminimalizować nasz zysk). Poziomy w drzewie na przemian są MAX, MIN, MAX, MIN, ... aż do liści, które
      niosą wartość statycznej funkcji oceniającej pozycję.
    </p>

    <h3>Trzy stany węzła w wizualizacji obok</h3>
    <ul>
      <li><strong>Zbadany (zielony)</strong> — algorytm wszedł i w pełni policzył wartość tego węzła.</li>
      <li>
        <strong>Obcięty w trakcie (czerwony, przekreślony, wartość z tyldą)</strong> — algorytm wszedł do
        węzła, zbadał CZĘŚĆ jego dzieci, po czym przerwał, bo dalsze badanie stało się prowizorycznie
        niepotrzebne. Węzeł ma wartość CZĘŚCIOWĄ (dolne ograniczenie tego, co mógłby dać), nie ostateczną.
      </li>
      <li>
        <strong>Nigdy nie odwiedzony (szary, znak zapytania)</strong> — algorytm w ogóle nie wszedł do tego
        węzła. Nie ma nawet częściowej wartości — to kategorycznie inna sytuacja niż „obcięty w trakcie":
        tam było chociaż jedno dziecko sprawdzone, tu nie ma żadnego.
      </li>
    </ul>

    <h3>Alfa i beta — co dokładnie oznaczają</h3>
    <p>
      <Tex math="\alpha" /> w danym węźle to najlepsza (największa) wartość, jaką gracz MAX ma już
      zagwarantowaną GDZIEŚ w drzewie, licząc od korzenia do tego węzła. <Tex math="\beta" /> to najlepsza
      (najmniejsza) wartość, jaką gracz MIN ma już zagwarantowaną. Obie wartości są przekazywane w dół
      drzewa (dziedziczone przez dzieci) i aktualizowane w trakcie przeszukiwania:
    </p>
    <Tex math="\alpha \leftarrow \max(\alpha, v) \quad \text{(w wezle MAX, po zbadaniu dziecka o wartosci } v \text{)}" block />
    <Tex math="\beta \leftarrow \min(\beta, v) \quad \text{(w wezle MIN, po zbadaniu dziecka o wartosci } v \text{)}" block />

    <h3>Warunek cięcia — i dlaczego on w ogóle działa</h3>
    <Tex math="\alpha \geq \beta \;\Rightarrow\; \text{obetnij pozostale dzieci tego wezla}" block />
    <p>
      Intuicja: <Tex math="\alpha" /> to „MAX ma gdzie indziej opcję dającą przynajmniej tyle", a{' '}
      <Tex math="\beta" /> to „MIN ma gdzie indziej opcję dającą co najwyżej tyle". Jeśli w danym węźle
      <Tex math="\alpha \geq \beta" />, to znaczy, że jeden z graczy (ten, który jest wyżej w drzewie i
      wybiera MIĘDZY tą gałęzią a inną) ma już alternatywę co najmniej tak dobrą, jak wszystko, co ta gałąź
      może jeszcze zaoferować — niezależnie od wartości jeszcze niezbadanych dzieci. Innymi słowy: dalsze
      przeszukiwanie tej gałęzi nie może już zmienić ostatecznej decyzji w korzeniu, bo przeciwny gracz i
      tak jej nie wybierze (albo i tak ją wybierze) niezależnie od wyniku. To dlatego można ją pominąć BEZ
      utraty poprawności wyniku — algorytm nie zgaduje, tylko dowodzi nieistotności tej gałęzi na podstawie
      informacji już zebranej gdzie indziej w drzewie.
    </p>

    <h3>Częsta pomyłka do skorygowania</h3>
    <p>
      Alfa-beta to NIE osobny algorytm heurystyczny, który „skraca" minimax kosztem jakości wyniku — to
      wciąż DOKŁADNIE minimax, tylko sprytniej policzony. Wynik końcowy (wartość korzenia i wybrany ruch)
      jest identyczny z wynikiem minimax bez obcinania — zyskuje się wyłącznie na liczbie zbadanych węzłów,
      nigdy na jakości decyzji. Drugi częsty błąd: mylenie α (dotyczy MAX, rośnie) z β (dotyczy MIN, maleje) —
      α to dolna granica dla MAX, β to górna granica dla MIN, a cięcie następuje, gdy te dwie granice się
      „miną" (α dogoni lub przegoni β).
    </p>

    <h3>Złożoność</h3>
    <ul>
      <li>Minimax bez obcinania: <Tex math="O(b^d)" /> węzłów (b = współczynnik rozgałęzienia, d = głębokość).</li>
      <li>
        Alfa-beta w najlepszym przypadku (idealna kolejność ruchów): <Tex math="O(b^{d/2})" /> — efektywnie
        podwaja osiągalną głębokość przy tym samym budżecie obliczeniowym.
      </li>
      <li>W najgorszym przypadku (zła kolejność): tyle samo węzłów co zwykły minimax, <Tex math="O(b^d)" />.</li>
    </ul>

    <h3>Gwarancje</h3>
    <p>
      Alfa-beta gwarantuje dokładnie ten sam wynik co minimax bez obcinania — nigdy nie obcina gałęzi, która
      mogłaby zmienić wartość korzenia. Jakość i liczba cięć zależą od kolejności rozpatrywania dzieci: im
      wcześniej trafi się na dobre ruchy, tym więcej można obciąć później (stąd znaczenie heurystyk
      porządkujących ruchy przed przeszukiwaniem).
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '02',
    slug: '02-minimax-alfa-beta',
    title: 'Minimax i obcinanie alfa-beta',
    category: 'przeszukiwanie-gry',
    summary:
      'To samo drzewo gry w dwóch wariantach: pełny minimax (każdy liść zbadany) i alfa-beta (część gałęzi ' +
      'nigdy nie odwiedzona, część obcięta w trakcie) — z jawnym uzasadnieniem alfa/beta dla każdego cięcia.',
  },

  theory,

  scenarios: [
    {
      id: 'minimax-bez-obcinania',
      title: '1. Minimax bez obcinania',
      description: 'Pełne, wyczerpujące przeszukiwanie — każdy z 12 liści drzewa zostaje zbadany.',
      build: buildPlainMinimaxSteps,
      render: (state: PlainState) => renderPlainMinimax(state),
    },
    {
      id: 'alfa-beta',
      title: '2. Alfa-beta',
      description:
        'To samo drzewo, te same wartości liści — obcinanie włączone. Śledź α/β przy każdym węźle i ' +
        'zobacz, dlaczego część gałęzi jest pomijana bez wpływu na wynik.',
      build: buildAlphaBetaSteps,
      render: (state: AlphaBetaState) => renderAlphaBeta(state),
    },
  ],
};

export default module;

// Nieużywany import zachowany celowo (Framer Motion dostępne dla ew. dalszych animacji węzłów).
void motion;

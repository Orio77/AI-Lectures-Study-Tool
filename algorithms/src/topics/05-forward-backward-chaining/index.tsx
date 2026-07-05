import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { Legend } from '../../sim/primitives/Legend';
import { StateBadge } from '../../sim/primitives/StateBadge';
import { HornClauseRow, type HornRowStatus } from '../../sim/primitives/HornClauseRow';
import { ProofTreeNode, type ProofNodeStatus } from '../../sim/primitives/ProofTreeNode';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNA BAZA WIEDZY (Horn clauses) — ta sama we wszystkich scenariuszach
// ─────────────────────────────────────────────────────────────────────────
// Fakty początkowe:
//   bird(tweety), penguin(tux), broken_wing(tweety)
// Reguły:
//   R1: flies(X)      ← bird(X), ¬broken_wing(X)
//   R2: is_penguin(X) ← penguin(X)
//   R3: cannot_fly(X) ← is_penguin(X)
//
// Forward chaining wyprowadzi: is_penguin(tux), cannot_fly(tux)
//   — NIE wyprowadzi flies(tweety) (negacja blokuje R1).
// Backward chaining dla cannot_fly(tux)? → dowód przez R3→R2→fakt.
// Backward chaining dla flies(tweety)? → R1, ale ¬broken_wing(tweety) pada.
// ═════════════════════════════════════════════════════════════════════════

const INITIAL_FACTS = ['bird(tweety)', 'penguin(tux)', 'broken_wing(tweety)'] as const;

const RULES = [
  { id: 'R1', text: 'flies(X) ← bird(X), ¬broken_wing(X)' },
  { id: 'R2', text: 'is_penguin(X) ← penguin(X)' },
  { id: 'R3', text: 'cannot_fly(X) ← is_penguin(X)' },
] as const;

type RuleId = (typeof RULES)[number]['id'];

const KB_X = 12;
const KB_W = 300;
const FACT_Y0 = 52;
const RULE_Y0 = 145;

// ─── WSPÓLNE RYSOWANIE BAZY WIEDZY ───────────────────────────────────────────

interface KBVisual {
  facts: string[];
  factStatus: Record<string, HornRowStatus>;
  ruleStatus: Record<RuleId, HornRowStatus>;
}

function emptyFactStatus(): Record<string, HornRowStatus> {
  const m: Record<string, HornRowStatus> = {};
  for (const f of INITIAL_FACTS) m[f] = 'idle';
  return m;
}

function emptyRuleStatus(): Record<RuleId, HornRowStatus> {
  return { R1: 'idle', R2: 'idle', R3: 'idle' };
}

function renderKB(kb: KBVisual, title: string) {
  const allFacts = [...INITIAL_FACTS, ...kb.facts.filter((f) => !INITIAL_FACTS.includes(f as (typeof INITIAL_FACTS)[number]))];
  return (
    <>
      <text x={KB_X + KB_W / 2} y={28} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#0f172a">
        {title}
      </text>
      <text x={KB_X} y={44} fontSize={10} fontWeight="bold" fill="#64748b">
        Fakty
      </text>
      {allFacts.map((f, i) => (
        <HornClauseRow
          key={f}
          x={KB_X}
          y={FACT_Y0 + i * 26}
          width={KB_W}
          kind="fact"
          label={f}
          status={kb.factStatus[f] ?? 'idle'}
        />
      ))}
      <text x={KB_X} y={RULE_Y0 - 10} fontSize={10} fontWeight="bold" fill="#64748b">
        Reguły Hornowskie
      </text>
      {RULES.map((r, i) => (
        <HornClauseRow
          key={r.id}
          x={KB_X}
          y={RULE_Y0 + i * 28}
          width={KB_W}
          kind="rule"
          id={r.id}
          label={r.text}
          status={kb.ruleStatus[r.id]}
        />
      ))}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Forward chaining (data-driven)
// ═════════════════════════════════════════════════════════════════════════

interface ForwardState {
  kb: KBVisual;
  mode: 'forward';
  scanRound: number;
  highlightPremise?: string;
  message: string;
  saturated: boolean;
}

function buildForwardSteps(): Step<ForwardState>[] {
  const steps: Step<ForwardState>[] = [];
  const derived: string[] = [];
  const factStatus = emptyFactStatus();
  const ruleStatus = emptyRuleStatus();

  const push = (
    narration: string,
    caption: string,
    extra: Partial<ForwardState> = {},
  ) => {
    for (const f of INITIAL_FACTS) factStatus[f] = 'idle';
    for (const f of derived) factStatus[f] = 'fired';
    steps.push({
      state: {
        kb: {
          facts: [...derived],
          factStatus: { ...factStatus },
          ruleStatus: { ...ruleStatus },
        },
        mode: 'forward',
        scanRound: extra.scanRound ?? 1,
        highlightPremise: extra.highlightPremise,
        message: extra.message ?? '',
        saturated: extra.saturated ?? false,
      },
      narration,
      caption,
    });
  };

  // 1
  for (const f of INITIAL_FACTS) factStatus[f] = 'fired';
  push(
    'Forward chaining (wnioskowanie w przód) startuje od ZNANYCH faktów i iteracyjnie stosuje reguły, ' +
      'których wszystkie przesłanki są już spełnione. To strategia data-driven — „mam fakty, co z nich ' +
      'wynika?". NIE myl z forward checking w CSP (tam chodzi o redukcję domen przy przypisywaniu ' +
      'zmiennych) ani z przeszukiwaniem „w przód" w grafie stanów.',
    'Start — fakty początkowe',
    { scanRound: 0, message: 'Baza: 3 fakty, 0 wyprowadzonych' },
  );

  // 2 — scan R1
  ruleStatus.R1 = 'checking';
  push(
    'Pierwsza iteracja: sprawdzamy R1 (flies(X) ← bird(X), ¬broken_wing(X)). Dla X=tweety: bird(tweety) ' +
      'jest w bazie ✓, ale broken_wing(tweety) TEŻ jest w bazie — więc przesłanka ¬broken_wing(tweety) ' +
      'jest FAŁSZYWA. Reguła NIE może się odpalić: w Horn clauses negacja w przesłance musi być spełniona ' +
      '(brak sprzecznego faktu).',
    'R1: zablokowana (negacja)',
    { highlightPremise: '¬broken_wing(tweety)', message: 'R1: przesłanka negatywna nie spełniona' },
  );
  ruleStatus.R1 = 'blocked';

  // 3 — scan R2
  ruleStatus.R2 = 'checking';
  push(
    'Sprawdzamy R2 (is_penguin(X) ← penguin(X)). Dla X=tux: penguin(tux) jest faktem w bazie — jedyna ' +
      'przesłanka jest spełniona. Reguła MOŻE się odpalić: wszystkie przesłanki (tu: jedna pozytywna) ' +
      'są prawdziwe.',
    'R2: przesłanki spełnione',
    { highlightPremise: 'penguin(tux)', message: 'R2: wszystkie przesłanki ✓' },
  );

  // 4 — fire R2
  derived.push('is_penguin(tux)');
  factStatus['is_penguin(tux)'] = 'fired';
  ruleStatus.R2 = 'fired';
  push(
    'R2 odpala się — modus ponens na klauzuli Hornowskiej: skoro penguin(tux) i reguła is_penguin(X)←penguin(X), ' +
      'dodajemy nowy fakt is_penguin(tux) do bazy. Forward chaining traktuje nowo wyprowadzone fakty tak samo ' +
      'jak początkowe — w następnej iteracji mogą odpalić kolejne reguły.',
    'R2 → is_penguin(tux)',
    { message: '+ is_penguin(tux)' },
  );

  // 5 — scan R3
  ruleStatus.R3 = 'checking';
  push(
    'Kontynuujemy skan w tej samej iteracji: R3 (cannot_fly(X) ← is_penguin(X)). Dla X=tux: is_penguin(tux) ' +
      'właśnie trafił do bazy — przesłanka spełniona. R3 może się odpalić.',
    'R3: przesłanki spełnione',
    { highlightPremise: 'is_penguin(tux)', message: 'R3: is_penguin(tux) ✓' },
  );

  // 6 — fire R3
  derived.push('cannot_fly(tux)');
  factStatus['cannot_fly(tux)'] = 'fired';
  ruleStatus.R3 = 'fired';
  push(
    'R3 odpala się → cannot_fly(tux) trafia do bazy. To logiczna konsekwencja: skoro tux jest pingwinem ' +
      '(is_penguin), to na mocy reguły nie może latać. Forward chaining nie pytał o żaden cel — po prostu ' +
      'wyprowadził wszystko, co da się wywnioskować z dostępnych faktów i reguł.',
    'R3 → cannot_fly(tux)',
    { message: '+ cannot_fly(tux)' },
  );

  // 7 — rescan R1
  ruleStatus.R1 = 'blocked';
  push(
    'Druga iteracja (pełny reskan): R1 nadal zablokowana dla tweety — broken_wing(tweety) wciąż w bazie, ' +
      'więc ¬broken_wing(tweety) fałszywe. flies(tweety) NIGDY nie zostanie wyprowadzone forward chainingiem ' +
      '(co jest poprawne: ptak ze złamanym skrzydłem nie spełnia warunków latania).',
    'Reskan: R1 wciąż zablokowana',
    { scanRound: 2, message: 'R1: bez zmian' },
  );

  // 8 — rescan R2, R3 — no new instances
  ruleStatus.R2 = 'idle';
  ruleStatus.R3 = 'idle';
  push(
    'R2 i R3: brak nowych instancji do wyprowadzenia (is_penguin(tux) i cannot_fly(tux) już są w bazie, ' +
      'a jedyne inne stałe to tweety — dla niego R2/R3 nie mają spełnionych przesłanek). Żadna reguła nie ' +
      'daje nowego faktu.',
    'Reskan: R2, R3 — brak nowych',
    { scanRound: 2, message: 'Brak nowych wyprowadzeń' },
  );

  // 9 — saturation
  push(
    'Punkt nasycenia (fixpoint): żadna reguła nie wyprowadza już nowych faktów. Końcowa baza zawiera ' +
      '5 faktów: 3 początkowe + is_penguin(tux) + cannot_fly(tux). Forward chaining zbadał WSZYSTKIE ' +
      'osiągalne konsekwencje — niezależnie od tego, czy ktokolwiek pytał o cannot_fly(tux) czy flies(tweety).',
    'Nasycenie — fixpoint',
    { scanRound: 2, message: 'Fixpoint: 5 faktów', saturated: true },
  );

  return steps;
}

function renderForward(state: ForwardState): React.ReactNode {
  return (
    <>
      <text x={480} y={22} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
        Forward chaining — data-driven
      </text>
      {renderKB(state.kb, 'Baza wiedzy')}
      <StateBadge
        x={480}
        y={55}
        label={`Iteracja ${state.scanRound}`}
        variant={state.saturated ? 'success' : 'info'}
        width={120}
      />
      <motion.rect
        x={340}
        y={75}
        width={280}
        height={90}
        rx={8}
        animate={{ fill: state.saturated ? '#f0fdf4' : '#f8fafc' }}
        stroke="#cbd5e1"
        strokeWidth={1.5}
      />
      <text x={350} y={95} fontSize={10} fontWeight="bold" fill="#475569">
        Akcja algorytmu
      </text>
      <text x={350} y={115} fontSize={10} fill="#334155">
        {state.message}
      </text>
      {state.highlightPremise && (
        <text x={350} y={135} fontSize={9} fill="#1d4ed8" fontFamily="ui-monospace, monospace">
          Przesłanka: {state.highlightPremise}
        </text>
      )}
      {state.saturated && (
        <text x={350} y={155} fontSize={9} fill="#166534">
          ✓ Nasycenie — brak nowych faktów
        </text>
      )}
      <Legend
        x={340}
        y={400}
        items={[
          { color: '#22c55e', label: 'Fakt / reguła aktywna' },
          { color: '#ef4444', label: 'Reguła zablokowana' },
          { color: '#3b82f6', label: 'Sprawdzanie reguły' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Backward chaining (goal-driven)
// ═════════════════════════════════════════════════════════════════════════

interface ProofNode {
  id: string;
  label: string;
  x: number;
  y: number;
  status: ProofNodeStatus;
  sublabel?: string;
}

interface ProofEdge {
  from: string;
  to: string;
}

interface BackwardState {
  kb: KBVisual;
  mode: 'backward';
  query: string;
  nodes: ProofNode[];
  edges: ProofEdge[];
  stack: string[];
  result: 'pending' | 'proved' | 'failed';
}

function buildBackwardSteps(): Step<BackwardState>[] {
  const steps: Step<BackwardState>[] = [];
  const factStatus = emptyFactStatus();
  const ruleStatus = emptyRuleStatus();

  const nodes: ProofNode[] = [];
  const edges: ProofEdge[] = [];
  let stack: string[] = [];
  let result: 'pending' | 'proved' | 'failed' = 'pending';

  const push = (narration: string, caption: string) => {
    for (const f of INITIAL_FACTS) factStatus[f] = 'idle';
    steps.push({
      state: {
        kb: { facts: [], factStatus: { ...factStatus }, ruleStatus: { ...ruleStatus } },
        mode: 'backward',
        query: 'cannot_fly(tux)?',
        nodes: nodes.map((n) => ({ ...n })),
        edges: edges.map((e) => ({ ...e })),
        stack: [...stack],
        result,
      },
      narration,
      caption,
    });
  };

  // 1
  push(
    'Backward chaining (wnioskowanie wstecz) startuje od ZAPYTANIA (celu): cannot_fly(tux)? Szuka reguły, ' +
      'której głowa (konkluzja) pasuje do celu, i próbuje udowodnić przesłanki tej reguły jako podcele. ' +
      'To strategia goal-driven — „czy ten fakt wynika z bazy?". NIE myl z abdukcją (tam szukamy ' +
      'przyczyn) ani z przeszukiwaniem wstecz w grafie (tam cofamy się po krawędziach stanów).',
    'Zapytanie: cannot_fly(tux)?',
  );

  // 2 — goal on stack
  stack = ['cannot_fly(tux)'];
  nodes.push({ id: 'g1', label: 'cannot_fly(tux)', x: 480, y: 80, status: 'active', sublabel: 'CEL' });
  push(
    'Cel cannot_fly(tux) trafia na stos podcelów. Algorytm szuka reguły z głową cannot_fly(X) — znajduje R3: ' +
      'cannot_fly(X) ← is_penguin(X). Żeby udowodnić cel, musi udowodnić przesłankę is_penguin(tux).',
    'Cel na stosie',
  );

  // 3 — R3 match
  ruleStatus.R3 = 'checking';
  nodes[0].status = 'pending';
  nodes.push({ id: 'g2', label: 'is_penguin(tux)', x: 480, y: 155, status: 'active', sublabel: 'via R3' });
  edges.push({ from: 'g1', to: 'g2' });
  stack = ['is_penguin(tux)', 'cannot_fly(tux)'];
  push(
    'Dopasowanie R3: głowa cannot_fly(X) unifikuje się z cannot_fly(tux) (X=tux). Powstaje podcel ' +
      'is_penguin(tux) — musi być udowodniony, zanim uznamy cannot_fly(tux) za prawdziwy.',
    'R3 → podcel is_penguin(tux)',
  );

  // 4 — R2 match
  ruleStatus.R3 = 'idle';
  ruleStatus.R2 = 'checking';
  nodes[1].status = 'pending';
  nodes.push({ id: 'g3', label: 'penguin(tux)', x: 480, y: 230, status: 'active', sublabel: 'via R2' });
  edges.push({ from: 'g2', to: 'g3' });
  stack = ['penguin(tux)', 'is_penguin(tux)', 'cannot_fly(tux)'];
  push(
    'Podcel is_penguin(tux): szukamy reguły z głową is_penguin(X) — to R2: is_penguin(X) ← penguin(X). ' +
      'Nowy podcel: penguin(tux). Drzewo dowodu rośnie w dół — każdy poziom to kolejna przesłanka do udowodnienia.',
    'R2 → podcel penguin(tux)',
  );

  // 5 — fact lookup
  ruleStatus.R2 = 'idle';
  factStatus['penguin(tux)'] = 'proved';
  nodes[2].status = 'proved';
  nodes[2].sublabel = 'FAKT ✓';
  stack = ['is_penguin(tux)', 'cannot_fly(tux)'];
  push(
    'penguin(tux) to FAKT w bazie (nie reguła) — nie trzeba nic dalej dowodzić, podcel spełniony od razu. ' +
      'To liść drzewa dowodu: algorytm cofa się (backtracking) do rodzica.',
    'Fakt penguin(tux) ✓',
  );

  // 6 — is_penguin proved
  ruleStatus.R2 = 'fired';
  factStatus['is_penguin(tux)'] = 'proved';
  nodes[1].status = 'proved';
  nodes[1].sublabel = 'R2 ✓';
  stack = ['cannot_fly(tux)'];
  push(
    'Skoro penguin(tux) jest prawdziwe i mamy regułę R2, modus ponens daje is_penguin(tux) — podcel ' +
      'zamknięty. Stos cofa się o jeden poziom: wracamy do cannot_fly(tux).',
    'is_penguin(tux) udowodnione',
  );

  // 7 — cannot_fly proved
  ruleStatus.R3 = 'fired';
  nodes[0].status = 'proved';
  nodes[0].sublabel = 'R3 ✓';
  stack = [];
  result = 'proved';
  push(
    'Ostatni podcel cannot_fly(tux): przesłanka is_penguin(tux) już udowodniona, R3 daje cannot_fly(tux). ' +
      'Stos pusty — zapytanie cannot_fly(tux)? odpowiedź: TAK (udowodnione). Backward chaining dotarł ' +
      'tylko po ścieżce R3→R2→fakt — reguły R1 (latanie) w ogóle nie sprawdzał, bo nie były potrzebne do celu.',
    'cannot_fly(tux) — TAK ✓',
  );

  // 8 — contrast failed query flies(tweety)
  const nodes2: ProofNode[] = [
    { id: 'f1', label: 'flies(tweety)', x: 480, y: 80, status: 'active', sublabel: 'CEL' },
    { id: 'f2', label: 'bird(tweety)', x: 420, y: 155, status: 'proved', sublabel: 'FAKT ✓' },
    { id: 'f3', label: '¬broken_wing(tweety)', x: 540, y: 155, status: 'failed', sublabel: 'FAIL' },
  ];
  const edges2: ProofEdge[] = [
    { from: 'f1', to: 'f2' },
    { from: 'f1', to: 'f3' },
  ];
  ruleStatus.R1 = 'blocked';
  factStatus['bird(tweety)'] = 'proved';
  push(
    'Dla porównania: zapytanie flies(tweety)? Backward chaining dopasowuje R1 → podcele bird(tweety) ' +
      '(fakt ✓) i ¬broken_wing(tweety). Ale broken_wing(tweety) JEST w bazie, więc negacja pada — ' +
      'dowód się wywraca. Odpowiedź: NIE (nieudowodnione). Ta sama baza, inne zapytanie — inna ścieżka.',
    'Kontrast: flies(tweety)? → NIE',
  );

  // Override last step state for contrast visualization
  steps[steps.length - 1].state = {
    kb: { facts: [], factStatus: { ...factStatus }, ruleStatus: { ...ruleStatus } },
    mode: 'backward',
    query: 'flies(tweety)?',
    nodes: nodes2,
    edges: edges2,
    stack: [],
    result: 'failed',
  };

  return steps;
}

function renderBackward(state: BackwardState): React.ReactNode {
  const nodeById = Object.fromEntries(state.nodes.map((n) => [n.id, n]));
  return (
    <>
      <text x={480} y={22} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
        Backward chaining — goal-driven
      </text>
      {renderKB(state.kb, 'Baza wiedzy')}
      <StateBadge
        x={480}
        y={48}
        label={state.query}
        variant={state.result === 'proved' ? 'success' : state.result === 'failed' ? 'error' : 'info'}
        width={160}
      />
      {state.edges.map((e) => {
        const a = nodeById[e.from];
        const b = nodeById[e.to];
        if (!a || !b) return null;
        return (
          <motion.line
            key={`${e.from}-${e.to}`}
            x1={a.x}
            y1={a.y + 24}
            x2={b.x}
            y2={b.y - 24}
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
        );
      })}
      {state.nodes.map((n) => (
        <ProofTreeNode
          key={n.id}
          x={n.x}
          y={n.y}
          label={n.label.length > 14 ? n.label.slice(0, 12) + '…' : n.label}
          status={n.status}
          sublabel={n.sublabel}
          r={26}
        />
      ))}
      {state.stack.length > 0 && (
        <>
          <text x={340} y={310} fontSize={10} fontWeight="bold" fill="#475569">
            Stos podcelów
          </text>
          {state.stack.map((s, i) => (
            <text key={s} x={350} y={330 + i * 18} fontSize={9} fontFamily="ui-monospace, monospace" fill="#334155">
              {i + 1}. {s}
            </text>
          ))}
        </>
      )}
      {state.result === 'proved' && (
        <text x={480} y={300} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#166534">
          ✓ Zapytanie udowodnione
        </text>
      )}
      {state.result === 'failed' && (
        <text x={480} y={300} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#991b1b">
          ✗ Dowód nieudany
        </text>
      )}
      <Legend
        x={340}
        y={400}
        items={[
          { color: '#3b82f6', label: 'Aktywny podcel' },
          { color: '#22c55e', label: 'Udowodniony' },
          { color: '#ef4444', label: 'Nieudowodniony' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Kontrast: forward vs backward na tej samej bazie
// ═════════════════════════════════════════════════════════════════════════

interface ContrastState {
  mode: 'contrast';
  forwardFacts: string[];
  forwardExplored: string[];
  backwardQuery: string;
  backwardPath: string[];
  backwardSkipped: string[];
  highlight: 'forward' | 'backward' | 'both';
  phase: number;
}

function buildContrastSteps(): Step<ContrastState>[] {
  const allDerived = ['is_penguin(tux)', 'cannot_fly(tux)'];
  const fcExplored = ['R1 (zablokowana)', 'R2 → is_penguin(tux)', 'R3 → cannot_fly(tux)', 'R1 (reskan)', 'R2, R3 (reskan)'];
  const bcPath = ['cannot_fly(tux)', '← R3', 'is_penguin(tux)', '← R2', 'penguin(tux) ✓'];
  const bcSkipped = ['R1 (flies)', 'bird(tweety)', 'broken_wing(tweety)', 'flies(tweety)'];

  return [
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS],
        forwardExplored: [],
        backwardQuery: 'cannot_fly(tux)?',
        backwardPath: [],
        backwardSkipped: [],
        highlight: 'both',
        phase: 0,
      },
      narration:
        'Ta sama baza Hornowska — dwa różne podejścia do wnioskowania. Forward chaining (lewa strona) ' +
        'startuje od faktów i wyprowadza WSZYSTKO osiągalne. Backward chaining (prawa strona) startuje ' +
        'od zapytania i eksploruje TYLKO ścieżki potrzebne do jego udowodnienia. Oba są dedukcyjne ' +
        '(wynik na pewno prawdziwy, jeśli baza jest spójna) — różnią się kierunkiem i zakresem przeszukiwania.',
      caption: 'Ta sama KB, dwa kierunki',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: fcExplored,
        backwardQuery: 'cannot_fly(tux)?',
        backwardPath: bcPath,
        backwardSkipped: bcSkipped,
        highlight: 'forward',
        phase: 1,
      },
      narration:
        'Forward chaining: po nasyceniu baza ma 5 faktów — wyprowadził is_penguin(tux) i cannot_fly(tux), ' +
        'ale też SPRAWDZIŁ R1 (choć zablokowaną). Przeszedł przez WSZYSTKIE reguły w każdej iteracji. ' +
        'Koszt: proporcjonalny do liczby reguł × iteracji, niezależnie od tego, co nas interesuje.',
      caption: 'Forward: wszystko osiągalne',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: fcExplored,
        backwardQuery: 'cannot_fly(tux)?',
        backwardPath: bcPath,
        backwardSkipped: bcSkipped,
        highlight: 'backward',
        phase: 2,
      },
      narration:
        'Backward chaining dla cannot_fly(tux)?: ścieżka R3→R2→fakt penguin(tux) — 3 kroki, 2 reguły. ' +
        'Reguła R1 (latanie) i fakty o tweety w ogóle nie weszły w grę. Gdy cel jest wąski, backward ' +
        'jest efektywniejszy — nie marnuje czasu na niepowiązane konsekwencje.',
      caption: 'Backward: tylko ścieżka celu',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: fcExplored,
        backwardQuery: 'cannot_fly(tux)?',
        backwardPath: bcPath,
        backwardSkipped: bcSkipped,
        highlight: 'both',
        phase: 3,
      },
      narration:
        'Kiedy które? Forward chaining: monitoring, alarmy, systemy ekspertowe z wieloma regułami reakcji ' +
        '(„co się stanie, gdy dodam ten fakt?"). Backward chaining: odpowiadanie na konkretne pytania ' +
        '(„czy ten pacjent ma tę chorobę?"). Na egzaminie (exam2 Q5): dla tej samej bazy oba dają ' +
        'SPÓJNE wyniki — ale backward sprawdza mniejszy zbiór ścieżek. To NIE abdukcja (odpowiedź a jest błędna).',
      caption: 'Kiedy które?',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: fcExplored,
        backwardQuery: 'flies(tweety)?',
        backwardPath: ['flies(tweety)', '← R1', 'bird(tweety) ✓', '¬broken_wing(tweety) ✗'],
        backwardSkipped: ['R2', 'R3', 'is_penguin', 'cannot_fly'],
        highlight: 'backward',
        phase: 4,
      },
      narration:
        'Inne zapytanie → inna ścieżka: flies(tweety)? Backward idzie R1→bird(tweety)✓, ¬broken_wing(tweety)✗ — ' +
        'NIE. Forward nigdy nie wyprowadziłby flies(tweety) (ta sama odpowiedź). Kluczowa pomyłka do unikania: ' +
        '„forward" w CSP (forward checking) i „forward chaining" w logice to RÓŻNE pojęcia — tu chodzi o ' +
        'wnioskowanie na klauzulach Hornowskich, nie o redukcję domen CSP.',
      caption: 'Inne zapytanie → inna ścieżka',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: fcExplored,
        backwardQuery: 'cannot_fly(tux)?',
        backwardPath: bcPath,
        backwardSkipped: bcSkipped,
        highlight: 'both',
        phase: 5,
      },
      narration:
        'Podsumowanie kontrastu: forward = data-driven, wyczerpujące, dobry gdy chcesz pełną bazę wiedzy; ' +
        'backward = goal-driven, selektywne, dobry gdy masz konkretne pytanie. Oba wymagają klauzul Hornowskich ' +
        '(co najwyżej jeden pozytywny literał w głowie reguły). Wyniki są równoważne — różni się tylko kolejność ' +
        'i zakres eksploracji, nie poprawność dedukcji (exam2 Q5: odpowiedź b).',
      caption: 'Podsumowanie',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: ['Wszystkie reguły × 2 iteracje'],
        backwardQuery: '(dowolne zapytanie)',
        backwardPath: ['Tylko reguły na ścieżce do celu'],
        backwardSkipped: ['Reszta KB nietknięta'],
        highlight: 'both',
        phase: 6,
      },
      narration:
        'Tabela mentalna na egzamin: Forward chaining — od faktów, dodaje konsekwencje, fixpoint. Backward ' +
        'chaining — od celu, rozbija na podcele, backtracking. Forward checking (CSP) — coś zupełnie innego. ' +
        'Backward search (graf) — też coś innego. Nazwy brzmią podobnie, ale domeny są rozłączne — dokładnie ' +
        'ten rodzaj pomyłki, który study_plan.md flaguje jako „brzmi podobnie, ale chyba nie to samo".',
      caption: 'Tabela — nie mylić nazw',
    },
    {
      state: {
        mode: 'contrast',
        forwardFacts: [...INITIAL_FACTS, ...allDerived],
        forwardExplored: fcExplored,
        backwardQuery: 'cannot_fly(tux)?',
        backwardPath: bcPath,
        backwardSkipped: bcSkipped,
        highlight: 'both',
        phase: 7,
      },
      narration:
        'Złożoność: forward — O(iteracje × reguły × dopasowania); w najgorszym przypadku iteracji może być ' +
        'tyle, ile głębokość łańcucha wyprowadzeń. Backward — O(głębokość dowodu × rozgałęzienie); przy wąskim ' +
        'celu zwykle taniej. Oba są kompletne dla Horn clauses (wyprowadzą wszystko, co wynika), ale backward ' +
        'może wcześniej przerwać, jeśli cel jest fałszywy (nie znajdzie dowodu).',
      caption: 'Złożoność i kompletność',
    },
  ];
}

function renderContrast(state: ContrastState): React.ReactNode {
  const fwdHighlight = state.highlight === 'forward' || state.highlight === 'both';
  const bwdHighlight = state.highlight === 'backward' || state.highlight === 'both';

  return (
    <>
      <text x={350} y={18} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
        Kontrast: forward vs backward — ta sama baza
      </text>

      {/* Forward panel */}
      <motion.rect
        x={10}
        y={35}
        width={330}
        height={200}
        rx={8}
        animate={{
          fill: fwdHighlight ? '#eff6ff' : '#f8fafc',
          stroke: fwdHighlight ? '#3b82f6' : '#e2e8f0',
        }}
        strokeWidth={fwdHighlight ? 2 : 1}
      />
      <text x={175} y={55} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#1e40af">
        Forward (data-driven)
      </text>
      <text x={20} y={75} fontSize={9} fill="#475569">
        Wyprowadzone fakty:
      </text>
      {state.forwardFacts.map((f, i) => (
        <text key={f} x={25} y={92 + i * 14} fontSize={8} fontFamily="ui-monospace, monospace" fill="#334155">
          {INITIAL_FACTS.includes(f as (typeof INITIAL_FACTS)[number]) ? '• ' : '+ '}
          {f}
        </text>
      ))}
      <text x={20} y={175} fontSize={9} fill="#475569">
        Przejścia:
      </text>
      {state.forwardExplored.slice(0, 3).map((e, i) => (
        <text key={e} x={25} y={192 + i * 13} fontSize={8} fill="#64748b">
          {e}
        </text>
      ))}

      {/* Backward panel */}
      <motion.rect
        x={360}
        y={35}
        width={330}
        height={200}
        rx={8}
        animate={{
          fill: bwdHighlight ? '#f0fdf4' : '#f8fafc',
          stroke: bwdHighlight ? '#22c55e' : '#e2e8f0',
        }}
        strokeWidth={bwdHighlight ? 2 : 1}
      />
      <text x={525} y={55} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#166534">
        Backward (goal-driven)
      </text>
      <text x={370} y={75} fontSize={9} fill="#475569">
        Zapytanie: {state.backwardQuery}
      </text>
      <text x={370} y={95} fontSize={9} fill="#475569">
        Ścieżka dowodu:
      </text>
      {state.backwardPath.map((p, i) => (
        <text key={`${p}-${i}`} x={380} y={112 + i * 14} fontSize={8} fontFamily="ui-monospace, monospace" fill="#334155">
          {p}
        </text>
      ))}
      <text x={370} y={175} fontSize={9} fill="#475569">
        Pominięte:
      </text>
      {state.backwardSkipped.slice(0, 3).map((s, i) => (
        <text key={s} x={380} y={192 + i * 13} fontSize={8} fill="#94a3b8">
          {s}
        </text>
      ))}

      {/* Shared KB reminder */}
      <rect x={10} y={250} width={680} height={95} rx={8} fill="#fafafa" stroke="#e2e8f0" strokeWidth={1} />
      <text x={350} y={270} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#475569">
        Wspólna baza Hornowska
      </text>
      <text x={20} y={290} fontSize={8} fontFamily="ui-monospace, monospace" fill="#334155">
        Fakty: bird(tweety), penguin(tux), broken_wing(tweety)
      </text>
      <text x={20} y={305} fontSize={8} fontFamily="ui-monospace, monospace" fill="#334155">
        R1: flies(X)←bird(X),¬broken_wing(X) | R2: is_penguin(X)←penguin(X) | R3: cannot_fly(X)←is_penguin(X)
      </text>
      <text x={20} y={330} fontSize={9} fill="#64748b">
        Forward sprawdza wszystkie reguły → wyprowadza {state.forwardFacts.length} faktów.
        Backward sprawdza tylko ścieżkę do zapytania → pomija resztę.
      </text>

      <Legend
        x={10}
        y={400}
        items={[
          { color: '#3b82f6', label: 'Forward — pełne nasycenie' },
          { color: '#22c55e', label: 'Backward — ścieżka celu' },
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
      Wnioskowanie na regułach to proces wyprowadzania nowych faktów z już znanych. W systemach opartych na
      klauzulach Hornowskich istnieją dwie podstawowe strategie: <strong>forward chaining</strong> (wnioskowanie
      w przód, data-driven) i <strong>backward chaining</strong> (wnioskowanie wstecz, goal-driven). Oba są
      dedukcyjne — każdy wyprowadzony fakt jest na pewno prawdziwy, o ile baza jest spójna.
    </p>

    <h3>Klauzula Hornowska</h3>
    <p>
      Klauzula Hornowska ma co najwyżej jeden pozytywny literał (bez negacji). W praktyce to reguła postaci:
    </p>
    <Tex math="H \leftarrow B_1, B_2, \ldots, B_n" block />
    <p>
      gdzie <Tex math="H" /> to głowa (konkluzja), a <Tex math="B_i" /> to przesłanki (ciało reguły). Fakt to
      klauzula Hornowska bez przesłanek: <Tex math="H" /> (asercja). Negacja może występować tylko w przesłankach
      jako <Tex math="\neg B" /> („brak faktu B").
    </p>

    <h3>Forward chaining</h3>
    <p>
      Start: zbiór faktów + reguły. W pętli: dla każdej reguły, jeśli wszystkie przesłanki są spełnione,
      dodaj głowę do bazy. Powtarzaj, aż żadna reguła nie wyprowadzi nowego faktu (punkt nasycenia / fixpoint).
    </p>
    <Tex math="\text{jeśli } B_1, \ldots, B_n \text{ są w bazie, dodaj } H" block />
    <p>
      Kierunek: od danych do konsekwencji. Dobry, gdy chcesz wiedzieć „co wynika z tego, co wiem" (monitoring,
      reaktywne systemy).
    </p>

    <h3>Backward chaining</h3>
    <p>
      Start: zapytanie (cel) <Tex math="G" />. Szukaj reguły z głową pasującą do <Tex math="G" />, udowodnij
      przesłanki jako podcele (rekurencyjnie). Jeśli cel jest faktem w bazie — sukces. Jeśli nie ma reguły
      ani faktu — porażka (backtracking).
    </p>
    <Tex math="\text{cel } G \leftarrow \text{udowodnij } B_1, \ldots, B_n" block />
    <p>
      Kierunek: od pytania do dowodu. Dobry, gdy masz konkretne zapytanie (diagnoza, weryfikacja hipotezy).
    </p>

    <h3>Częste pomyłki do skorygowania</h3>
    <ul>
      <li>
        <strong>Forward chaining ≠ forward checking (CSP)</strong> — forward checking redukuje domeny zmiennych
        przy backtrackingu CSP; forward chaining wnioskuje nowe fakty z reguł Hornowskich. Inna domena, podobna
        nazwa.
      </li>
      <li>
        <strong>Backward chaining ≠ backward search (graf)</strong> — backward search cofa się po krawędziach
        grafu stanów; backward chaining rozbija cel na podcele w sieci reguł logicznych.
      </li>
      <li>
        <strong>Backward chaining ≠ abdukcja</strong> — abdukcja szuka najbardziej prawdopodobnej przyczyny
        (wynik niepewny); backward chaining to dedukcja (wynik pewny, jeśli dowód się powiedzie). Na egzaminie
        (exam2 Q5) odpowiedź a („abdukcja") jest błędna.
      </li>
      <li>
        <strong>Równoważność wyników</strong> — dla tej samej bazy oba podejścia dają spójne odpowiedzi
        (exam2 Q5: odpowiedź b). Różni się zakres eksploracji, nie poprawność.
      </li>
    </ul>

    <h3>Złożoność</h3>
    <ul>
      <li>
        Forward: <Tex math="O(r \cdot i \cdot m)" /> — reguły <Tex math="r" />, iteracje <Tex math="i" /> (głębokość
        łańcucha), dopasowania <Tex math="m" />.
      </li>
      <li>
        Backward: <Tex math="O(d \cdot b)" /> — głębokość dowodu <Tex math="d" />, rozgałęzienie <Tex math="b" />;
        przy wąskim celu zwykle mniej pracy niż pełne nasycenie forward.
      </li>
      <li>
        Oba są kompletne dla Horn clauses w sensie, że znajdą dowód, jeśli istnieje.
      </li>
    </ul>

    <h3>Kiedy które?</h3>
    <ul>
      <li><strong>Forward</strong> — wiele reguł reakcji, pełna baza wiedzy, brak konkretnego pytania.</li>
      <li><strong>Backward</strong> — konkretne zapytanie, wąski cel, duża baza z mało istotnymi regułami.</li>
    </ul>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────

const module: TopicModule = {
  meta: {
    id: '05',
    slug: '05-forward-backward-chaining',
    title: 'Wnioskowanie w przód i wstecz (Horn clauses)',
    category: 'csp-logika-planowanie',
    summary:
      'Ta sama baza Hornowska w trzech wariantach: forward chaining (od faktów do nasycenia), backward chaining ' +
      '(od zapytania przez drzewo podcelów) i kontrast — kiedy które, i czego NIE mylić z CSP/grafem.',
  },

  theory,

  scenarios: [
    {
      id: 'forward-chaining',
      title: '1. Forward chaining',
      description:
        'Od znanych faktów — iteracyjne stosowanie reguł aż do punktu nasycenia. Widać, która reguła odpala się i dlaczego.',
      build: buildForwardSteps,
      render: (state: ForwardState) => renderForward(state),
    },
    {
      id: 'backward-chaining',
      title: '2. Backward chaining',
      description:
        'Od zapytania cannot_fly(tux)? — drzewo podcelów, dopasowanie reguł, dowód przez fakty. Kontrast z nieudanym flies(tweety)?.',
      build: buildBackwardSteps,
      render: (state: BackwardState) => renderBackward(state),
    },
    {
      id: 'kontrast',
      title: '3. Kontrast forward vs backward',
      description:
        'Ta sama KB: forward wyprowadza wszystko osiągalne, backward tylko ścieżkę do zapytania — plus ostrzeżenie przed myleniem nazw.',
      build: buildContrastSteps,
      render: (state: ContrastState) => renderContrast(state),
    },
  ],
};

export default module;

void motion;

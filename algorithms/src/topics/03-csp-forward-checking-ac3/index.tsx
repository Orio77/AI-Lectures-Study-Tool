import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { Legend } from '../../sim/primitives/Legend';
import {
  CSPVariableNode,
  CSP_ALL_COLORS,
  type CSPColor,
  type CSPNodeStatus,
} from '../../sim/primitives/CSPVariableNode';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNY MODEL: KOLOROWANIE MAPY AUSTRALII
// ─────────────────────────────────────────────────────────────────────────
// Ta SAMA mapa (te same zmienne, ta sama struktura grafu ograniczeń, ta sama
// dziedzina {czerwony, zielony, niebieski}) jest reużywana we WSZYSTKICH
// pięciu scenariuszach, dokładnie tak jak każe action_plan.md — żeby dało
// się bezpośrednio porównywać, o ile więcej/mniej pracy wykonuje każda
// technika na TYM SAMYM problemie.
//
// Zmienne: WA, NT, SA, Q, NSW, V (regiony kontynentu) + T (Tasmania — wyspa,
// fizycznie niepołączona z żadnym innym regionem — zero więzów).
// Więzy: sąsiadujące regiony muszą mieć różne kolory (więzy binarne "≠").
// Układ węzłów na płótnie z grubsza odwzorowuje prawdziwą mapę (WA po lewej,
// NT u góry, SA w centrum jako "hub" o najwyższym stopniu, Q w prawym górnym
// rogu, NSW po prawej, V w prawym dolnym rogu, T jako osobna wyspa) — dzięki
// temu struktura grafu (SA = hub, T = izolowany węzeł) jest widoczna gołym
// okiem, co ma znaczenie w Scenariuszu 5 (redukcja grafu do drzewa).
// ═════════════════════════════════════════════════════════════════════════

type VarId = 'WA' | 'NT' | 'SA' | 'Q' | 'NSW' | 'V' | 'T';

const ALL_VARS: VarId[] = ['WA', 'NT', 'SA', 'Q', 'NSW', 'V', 'T'];

const VAR_POS: Record<VarId, { x: number; y: number }> = {
  WA: { x: 95, y: 215 },
  NT: { x: 250, y: 78 },
  SA: { x: 280, y: 232 },
  Q: { x: 452, y: 68 },
  NSW: { x: 472, y: 218 },
  V: { x: 420, y: 330 },
  T: { x: 625, y: 300 },
};

// Nieskierowane krawędzie grafu ograniczeń (więzy binarne "różne kolory").
const EDGES: Array<[VarId, VarId]> = [
  ['WA', 'NT'],
  ['WA', 'SA'],
  ['NT', 'SA'],
  ['NT', 'Q'],
  ['SA', 'Q'],
  ['SA', 'NSW'],
  ['SA', 'V'],
  ['Q', 'NSW'],
  ['NSW', 'V'],
];

function edgeKey(a: VarId, b: VarId): string {
  return [a, b].sort().join('-');
}

const NEIGHBORS: Record<VarId, VarId[]> = (() => {
  const m = { WA: [], NT: [], SA: [], Q: [], NSW: [], V: [], T: [] } as Record<VarId, VarId[]>;
  for (const [a, b] of EDGES) {
    m[a].push(b);
    m[b].push(a);
  }
  return m;
})();
void NEIGHBORS; // dokumentacyjnie: pełna lista sąsiedztw używana przy projektowaniu przebiegów poniżej

function fullDomain(): CSPColor[] {
  return [...CSP_ALL_COLORS];
}

interface NodeVisual {
  domain: CSPColor[];
  assigned?: CSPColor;
  status: CSPNodeStatus;
}

function initialNodes(): Record<VarId, NodeVisual> {
  const m = {} as Record<VarId, NodeVisual>;
  for (const v of ALL_VARS) m[v] = { domain: fullDomain(), status: 'idle' };
  return m;
}

function cloneNodes(nodes: Record<VarId, NodeVisual>): Record<VarId, NodeVisual> {
  const m = {} as Record<VarId, NodeVisual>;
  for (const v of ALL_VARS) {
    m[v] = { domain: [...nodes[v].domain], assigned: nodes[v].assigned, status: nodes[v].status };
  }
  return m;
}

function assignVar(nodes: Record<VarId, NodeVisual>, v: VarId, color: CSPColor) {
  nodes[v] = { domain: [color], assigned: color, status: 'assigned' };
}

function unassignVar(nodes: Record<VarId, NodeVisual>, v: VarId, domain: CSPColor[], status: CSPNodeStatus = 'idle') {
  nodes[v] = { domain, assigned: undefined, status };
}

// ─── WSPÓLNE RYSOWANIE: krawędzie, węzły, "wyspa Tasmania" ─────────────────

type EdgeVariant = 'idle' | 'active' | 'cycle' | 'dim';

const EDGE_STYLE: Record<EdgeVariant, { stroke: string; width: number; opacity: number; dash?: string }> = {
  idle: { stroke: '#cbd5e1', width: 1.5, opacity: 1 },
  active: { stroke: '#2563eb', width: 3, opacity: 1 },
  cycle: { stroke: '#f97316', width: 3, opacity: 1 },
  dim: { stroke: '#e2e8f0', width: 1, opacity: 0.55, dash: '3,3' },
};

function Edge({ a, b, variant }: { a: VarId; b: VarId; variant: EdgeVariant }) {
  const p1 = VAR_POS[a];
  const p2 = VAR_POS[b];
  const style = EDGE_STYLE[variant];
  return (
    <motion.line
      x1={p1.x}
      y1={p1.y}
      x2={p2.x}
      y2={p2.y}
      animate={{ stroke: style.stroke, strokeWidth: style.width, opacity: style.opacity }}
      strokeDasharray={style.dash}
      transition={{ duration: 0.3 }}
    />
  );
}

function Title({ text }: { text: string }) {
  return (
    <text x={350} y={18} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
      {text}
    </text>
  );
}

/** Wspólna scena: tytuł + graf ograniczeń (krawędzie + węzły CSP) + "wyspa" Tasmanii. */
function MapScene({
  nodes,
  title,
  activeKeys,
  cycleKeys,
  dimmedVars,
  hideVar,
}: {
  nodes: Record<VarId, NodeVisual>;
  title: string;
  activeKeys?: Set<string>;
  cycleKeys?: Set<string>;
  dimmedVars?: Set<VarId>;
  hideVar?: VarId;
}) {
  return (
    <>
      <Title text={title} />

      {/* dekoracyjne oznaczenie wyspy — T nie ma żadnych więzów z resztą mapy */}
      <ellipse
        cx={VAR_POS.T.x}
        cy={VAR_POS.T.y}
        rx={58}
        ry={50}
        fill="#eff6ff"
        stroke="#93c5fd"
        strokeWidth={1.5}
        strokeDasharray="4,3"
      />
      <text x={VAR_POS.T.x} y={VAR_POS.T.y - 58} textAnchor="middle" fontSize={9} fill="#60a5fa">
        wyspa — 0 więzów
      </text>

      {EDGES.map(([a, b]) => {
        const key = edgeKey(a, b);
        const touchesHidden = hideVar !== undefined && (a === hideVar || b === hideVar);
        const variant: EdgeVariant = cycleKeys?.has(key)
          ? 'cycle'
          : activeKeys?.has(key)
            ? 'active'
            : touchesHidden
              ? 'dim'
              : 'idle';
        return <Edge key={key} a={a} b={b} variant={variant} />;
      })}

      {ALL_VARS.map((v) => {
        const pos = VAR_POS[v];
        const n = nodes[v];
        const isDimmed = (dimmedVars?.has(v) ?? false) || v === hideVar;
        return (
          <g key={v} opacity={isDimmed ? 0.32 : 1}>
            <CSPVariableNode x={pos.x} y={pos.y} id={v} domain={n.domain} assigned={n.assigned} status={n.status} />
          </g>
        );
      })}
    </>
  );
}

/** Panel informujący o stanie kolejki łuków AC-3 / MAC (dolny pasek sceny). */
function QueuePanel({
  currentArc,
  queueRemaining,
  note,
}: {
  currentArc?: [VarId, VarId];
  queueRemaining: number;
  note?: string;
}) {
  return (
    <g>
      <rect x={16} y={396} width={668} height={56} rx={8} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
      <text x={30} y={416} fontSize={11.5} fontWeight="bold" fill="#0f172a">
        {currentArc
          ? `Bieżący łuk: REVISE(${currentArc[0]}, ${currentArc[1]})`
          : 'Kolejka pusta — osiągnięto punkt stały (fixpoint)'}
      </text>
      <text x={30} y={432} fontSize={10} fill="#475569">
        {`Łuków skierowanych w kolejce: ${queueRemaining}.`}
      </text>
      {note && (
        <text x={30} y={446} fontSize={10} fill="#9a3412" fontWeight="bold">
          {note}
        </text>
      )}
    </g>
  );
}

const STANDARD_LEGEND = [
  { color: '#3b82f6', label: 'Krawędź aktywna w tym kroku' },
  { color: '#0f172a', label: 'Kropki = pozostała dziedzina' },
  { color: '#b91c1c', label: 'Węzeł bez legalnego koloru' },
];

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Baseline: backtracking BEZ żadnego wnioskowania
// ═════════════════════════════════════════════════════════════════════════

interface S1State {
  nodes: Record<VarId, NodeVisual>;
  activeEdgeKeys: string[];
}

function buildBaselineSteps(): Step<S1State>[] {
  const steps: Step<S1State>[] = [];
  const nodes = initialNodes();

  const push = (narration: string, caption: string, activeEdgeKeys: string[] = []) => {
    steps.push({ state: { nodes: cloneNodes(nodes), activeEdgeKeys }, narration, caption });
  };

  push(
    'Scenariusz bazowy: zwykłe przeszukiwanie z powrotami (backtracking), BEZ żadnego wnioskowania. ' +
      'Kolejność przypisywania zmiennych: WA, NT, Q, NSW, V, SA, T. Zasada jest prosta i "ślepa": przy ' +
      'każdym przypisaniu sprawdzamy więzy TYLKO względem sąsiadów, którzy są JUŻ przypisani — sąsiedzi, ' +
      'którzy jeszcze czekają w kolejce, są całkowicie ignorowani, dopóki sami nie zostaną przypisani. ' +
      'Żadna dziedzina nie jest z góry zawężana ani sprawdzana na zapas.',
    'Start',
  );

  assignVar(nodes, 'WA', 'czerwony');
  push(
    'WA nie ma jeszcze ŻADNEGO przypisanego sąsiada (NT i SA czekają w kolejce), więc każdy z trzech ' +
      'kolorów jest równie legalny. Wybieramy czerwony — wybór całkowicie arbitralny, bo backtracking bez ' +
      'wnioskowania nie ma żadnej heurystyki, która preferowałaby jeden kolor nad drugim.',
    'WA = czerwony',
  );

  assignVar(nodes, 'NT', 'zielony');
  push(
    'NT sprawdzamy TYLKO względem WA — to jedyny już przypisany sąsiad NT (SA i Q wciąż czekają, więc ' +
      'backtracking w ogóle na nie teraz nie patrzy). WA = czerwony, więc NT nie może być czerwony. Spośród ' +
      'dwóch pozostałych legalnych kolorów wybieramy zielony.',
    'NT = zielony',
    [edgeKey('WA', 'NT')],
  );

  assignVar(nodes, 'Q', 'niebieski');
  push(
    'Q sprawdzamy TYLKO względem NT — jedynego już przypisanego sąsiada Q (SA i NSW nadal czekają). ' +
      'NT = zielony, więc Q ≠ zielony. Wybieramy niebieski. Zapamiętaj ten wybór — to jest dokładnie ten ' +
      'moment, w którym cały ten przebieg staje się nierozwiązywalny, choć czysty backtracking nie ma ' +
      'najmniejszego sposobu, żeby to teraz zauważyć: sprawdza tylko NT, nie zagląda dalej.',
    'Q = niebieski (pozornie OK)',
    [edgeKey('NT', 'Q')],
  );

  assignVar(nodes, 'NSW', 'czerwony');
  push(
    'NSW sprawdzamy TYLKO względem Q — jedynego już przypisanego sąsiada NSW (SA i V nadal czekają). ' +
      'Q = niebieski, więc NSW ≠ niebieski. Wybieramy czerwony. Wciąż zero konfliktów wykrytych — z ' +
      'lokalnego punktu widzenia backtrackingu wszystko idzie gładko.',
    'NSW = czerwony',
    [edgeKey('Q', 'NSW')],
  );

  assignVar(nodes, 'V', 'zielony');
  push(
    'V sprawdzamy TYLKO względem NSW — jedynego już przypisanego sąsiada V (SA nadal czeka). ' +
      'NSW = czerwony, więc V ≠ czerwony. Wybieramy zielony. Pięć zmiennych przypisanych z rzędu, ani ' +
      'jeden konflikt nie został jeszcze wykryty. To złudne poczucie postępu jest istotą problemu: żadna z ' +
      'tych pięciu decyzji nie została sprawdzona pod kątem wpływu na SA, bo SA po prostu jeszcze nie ' +
      'istniała z punktu widzenia algorytmu.',
    'V = zielony',
    [edgeKey('NSW', 'V')],
  );

  {
    const failEdges: string[] = [
      edgeKey('WA', 'SA'),
      edgeKey('NT', 'SA'),
      edgeKey('SA', 'Q'),
      edgeKey('SA', 'NSW'),
      edgeKey('SA', 'V'),
    ];
    unassignVar(nodes, 'SA', [], 'failed');
    push(
      'Dopiero teraz, przy SZÓSTEJ zmiennej, SA musi zostać sprawdzona względem WSZYSTKICH swoich pięciu ' +
        'sąsiadów naraz — bo SA graniczy z WA, NT, Q, NSW i V, a wszystkie pięć są już przypisane. Próbujemy ' +
        'po kolei: czerwony? koliduje z WA i z NSW. zielony? koliduje z NT i z V. niebieski? koliduje z Q. ' +
        'Wszystkie TRZY kolory odpadają — SA nie ma żadnej legalnej wartości. To jest ślepy zaułek, a został ' +
        'odkryty dopiero PO przypisaniu pięciu innych zmiennych. Cała ta praca (zwłaszcza NSW i V, które nie ' +
        'miały żadnego wpływu na wynik) właśnie okazuje się być zmarnowana.',
      'SA: BRAK legalnego koloru!',
      failEdges,
    );
  }

  assignVar(nodes, 'V', 'niebieski');
  push(
    'Jedyny mechanizm naprawczy czystego backtrackingu: cofnij się do OSTATNIO przypisanej zmiennej (V) i ' +
      'spróbuj jej kolejnej legalnej wartości. V miała dwie opcje względem NSW = czerwony: zielony (już ' +
      'wypróbowany) i niebieski (nowy). Próbujemy V = niebieski.',
    'Nawrót: V = niebieski',
    [edgeKey('NSW', 'V')],
  );

  {
    const failEdges: string[] = [
      edgeKey('WA', 'SA'),
      edgeKey('NT', 'SA'),
      edgeKey('SA', 'Q'),
      edgeKey('SA', 'NSW'),
      edgeKey('SA', 'V'),
    ];
    unassignVar(nodes, 'SA', [], 'failed');
    push(
      'Sprawdzamy SA ponownie: WA = czerwony, NT = zielony, Q = niebieski, NSW = czerwony, V = niebieski. ' +
        'Nadal wszystkie trzy kolory są zajęte — zmiana V z zielony na niebieski niczego tu nie zmienia, bo ' +
        'prawdziwa przyczyna leży w kombinacji WA + NT + Q, przypisanej dużo wcześniej. To pokazuje kluczową ' +
        'słabość: backtracking bez wnioskowania naprawia OBJAW (próbuje innej wartości V), a nie PRZYCZYNĘ.',
      'SA: znowu brak koloru!',
      failEdges,
    );
  }

  unassignVar(nodes, 'V', fullDomain());
  push(
    'V ma tylko dwie legalne wartości względem NSW = czerwony i obie już zawiodły — V jest wyczerpana, ' +
      'więc backtracking cofa się o kolejny poziom, do NSW. Ale to nadal nie pomoże: dopóki WA = czerwony, ' +
      'NT = zielony i Q = niebieski stoją razem, SA jest skazana na porażkę NIEZALEŻNIE od NSW i V — ' +
      'algorytm musiałby wyczerpać wszystkie 2×2 = 4 kombinacje NSW×V (widzieliśmy już 2 z nich), zanim w ' +
      'ogóle cofnie się aż do Q, czyli do miejsca, gdzie naprawdę leży przyczyna błędu. To jest cena braku ' +
      'wnioskowania: błąd jest wykrywany i "naprawiany" w złym miejscu, bardzo późno, kosztem wielu ' +
      'zbędnych prób. W następnym scenariuszu forward checking wykryje TEN SAM błąd natychmiast po ' +
      'przypisaniu Q — czyli trzy przypisania wcześniej, zanim NSW i V zostaną w ogóle tknięte.',
    'Podsumowanie: spóźnione wykrycie',
  );

  return steps;
}

function renderBaseline(state: S1State): React.ReactNode {
  return (
    <>
      <MapScene nodes={state.nodes} title="1. Backtracking bez wnioskowania" activeKeys={new Set(state.activeEdgeKeys)} />
      <Legend x={16} y={352} items={STANDARD_LEGEND} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Forward checking (sprawdzanie w przód)
// ═════════════════════════════════════════════════════════════════════════

interface S2State {
  nodes: Record<VarId, NodeVisual>;
  activeEdgeKeys: string[];
}

function pruneDomain(nodes: Record<VarId, NodeVisual>, v: VarId, color: CSPColor): boolean {
  const n = nodes[v];
  if (n.assigned) return false;
  if (!n.domain.includes(color)) return false;
  n.domain = n.domain.filter((c) => c !== color);
  return true;
}

function buildForwardCheckingSteps(): Step<S2State>[] {
  const steps: Step<S2State>[] = [];
  const nodes = initialNodes();

  const push = (narration: string, caption: string, activeEdgeKeys: string[] = []) => {
    steps.push({ state: { nodes: cloneNodes(nodes), activeEdgeKeys }, narration, caption });
  };

  push(
    'Ta sama mapa, ta sama kolejność zmiennych (WA, NT, Q, NSW, V, SA, T) — ale teraz WŁĄCZAMY sprawdzanie ' +
      'w przód (forward checking). Zasada: NATYCHMIAST po każdym przypisaniu usuwamy przypisany kolor z ' +
      'dziedzin WSZYSTKICH nieprzypisanych sąsiadów tej zmiennej. Jeśli którakolwiek dziedzina stanie się ' +
      'pusta, wiemy o porażce OD RAZU — nie trzeba czekać, aż algorytm faktycznie dotrze do tej zmiennej.',
    'Start',
  );

  assignVar(nodes, 'WA', 'czerwony');
  pruneDomain(nodes, 'NT', 'czerwony');
  pruneDomain(nodes, 'SA', 'czerwony');
  push(
    'WA = czerwony. Forward checking natychmiast usuwa czerwony z dziedzin OBU nieprzypisanych sąsiadów ' +
      'WA: NT i SA. Obie dziedziny kurczą się z 3 do 2 kolorów — to dokładnie te kropki, które właśnie ' +
      'zniknęły spod węzłów NT i SA.',
    'WA=czerwony → przycina NT, SA',
    [edgeKey('WA', 'NT'), edgeKey('WA', 'SA')],
  );

  assignVar(nodes, 'NT', 'zielony');
  pruneDomain(nodes, 'SA', 'zielony');
  pruneDomain(nodes, 'Q', 'zielony');
  push(
    'NT = zielony (jedna z dwóch opcji, jakie jej zostały). Forward checking usuwa zielony z dziedzin ' +
      'nieprzypisanych sąsiadów NT: SA i Q. Dziedzina SA kurczy się z {zielony, niebieski} do {niebieski} — ' +
      'JEDNA jedyna opcja! Jeszcze nie awaria, ale SA jest teraz o krok od ślepego zaułka. Dziedzina Q ' +
      'kurczy się do {czerwony, niebieski}.',
    'NT=zielony → SA ma już tylko 1 opcję!',
    [edgeKey('NT', 'SA'), edgeKey('NT', 'Q')],
  );

  {
    const removedFromSA = pruneDomain(nodes, 'SA', 'niebieski');
    pruneDomain(nodes, 'NSW', 'niebieski');
    assignVar(nodes, 'Q', 'niebieski');
    if (removedFromSA) nodes.SA.status = 'failed';
    push(
      'Q = niebieski (dokładnie ten sam wybór, co w Scenariuszu 1). Forward checking natychmiast usuwa ' +
        'niebieski z dziedzin nieprzypisanych sąsiadów Q: SA i NSW. Ale dziedzina SA to w tej chwili ' +
        'JEDYNIE {niebieski} — usunięcie niebieskiego zostawia PUSTY zbiór! Forward checking wykrywa tę ' +
        'porażkę NATYCHMIAST, po zaledwie TRZECH przypisaniach (WA, NT, Q) — w Scenariuszu 1 ten sam ' +
        'fundamentalny błąd (WA + NT + Q razem wykluczają wszystkie trzy kolory dla SA) został odkryty ' +
        'dopiero przy SZÓSTEJ zmiennej. NSW i V nigdy nie musiały zostać dotknięte.',
      'Q=niebieski → SA: PUSTA dziedzina!',
      [edgeKey('SA', 'Q'), edgeKey('Q', 'NSW')],
    );
  }

  {
    unassignVar(nodes, 'Q', ['czerwony'], 'idle');
    unassignVar(nodes, 'SA', ['niebieski'], 'idle');
    unassignVar(nodes, 'NSW', fullDomain(), 'idle');
    push(
      'Cofamy przypisanie Q = niebieski. Trzeba też ODWRÓCIĆ przycięcia, które ta nieudana decyzja ' +
        'spowodowała: SA wraca do {niebieski}, NSW wraca do pełnej dziedziny {czerwony, zielony, niebieski}. ' +
        'Wartość niebieski dla Q zostaje odrzucona na stałe (już wiemy, że prowadzi do porażki) — Q ma ' +
        'teraz tylko jedną nieprzetestowaną opcję: czerwony. To jedyny backtrack w całym tym scenariuszu.',
      'Nawrót: cofamy Q i przywracamy dziedziny',
    );
  }

  assignVar(nodes, 'Q', 'czerwony');
  pruneDomain(nodes, 'SA', 'czerwony');
  pruneDomain(nodes, 'NSW', 'czerwony');
  push(
    'Q = czerwony (jedyna pozostała opcja). Forward checking usuwa czerwony z dziedzin SA i NSW. SA to ' +
      '{niebieski} — usunięcie czerwonego nic nie zmienia (czerwonego tam i tak nie było). NSW kurczy się ' +
      'z pełnej dziedziny do {zielony, niebieski}.',
    'Q=czerwony → przycina SA (bez zmian), NSW',
    [edgeKey('SA', 'Q'), edgeKey('Q', 'NSW')],
  );

  assignVar(nodes, 'NSW', 'zielony');
  pruneDomain(nodes, 'SA', 'zielony');
  pruneDomain(nodes, 'V', 'zielony');
  push(
    'NSW = zielony. Forward checking usuwa zielony z dziedzin SA i V. SA pozostaje {niebieski} (bez ' +
      'zmian). V kurczy się z pełnej dziedziny do {czerwony, niebieski}.',
    'NSW=zielony → przycina SA (bez zmian), V',
    [edgeKey('SA', 'NSW'), edgeKey('NSW', 'V')],
  );

  assignVar(nodes, 'V', 'czerwony');
  pruneDomain(nodes, 'SA', 'czerwony');
  push(
    'V = czerwony. Forward checking usuwa czerwony z dziedziny jedynego nieprzypisanego sąsiada V, czyli ' +
      'SA — bez zmian (czerwonego tam i tak nie było, SA to nadal {niebieski}).',
    'V=czerwony → przycina SA (bez zmian)',
    [edgeKey('SA', 'V')],
  );

  assignVar(nodes, 'SA', 'niebieski');
  push(
    'SA = niebieski — jedyna pozostała opcja w jej dziedzinie, więc to przypisanie jest w pełni ' +
      'wymuszone, żadnej decyzji nie trzeba już podejmować. Wszyscy sąsiedzi SA (WA, NT, Q, NSW, V) są już ' +
      'przypisani, więc forward checking nie ma już nikogo do przycięcia.',
    'SA = niebieski (wymuszone)',
  );

  assignVar(nodes, 'T', 'czerwony');
  push(
    'T (Tasmania) nie ma ŻADNYCH sąsiadów w grafie ograniczeń, więc żaden kolor nigdy nie został z jej ' +
      'dziedziny usunięty — każdy wybór jest zawsze legalny. Wybieramy czerwony. Rozwiązanie kompletne: ' +
      'WA=czerwony, NT=zielony, SA=niebieski, Q=czerwony, NSW=zielony, V=czerwony, T=czerwony.',
    'T = czerwony — rozwiązanie kompletne!',
  );

  push(
    'Podsumowanie: forward checking potrzebowało dokładnie JEDNEGO nawrotu (przy Q) i wykryło ten sam ' +
      'fundamentalny konflikt trzy przypisania wcześniej niż baseline ze Scenariusza 1 (po trzecim ' +
      'przypisaniu zamiast dopiero przy szóstym). Kluczowe ograniczenie: forward checking przycina ' +
      'WYŁĄCZNIE dziedziny BEZPOŚREDNICH, nieprzypisanych sąsiadów właśnie przypisanej zmiennej — nie ' +
      'propaguje dalej. Zobaczymy w Scenariuszu 4 (MAC), że pójście o krok dalej — propagacja przez CAŁY ' +
      'graf — potrafi wykryć ten sam problem jeszcze wcześniej, bez żadnego nawrotu.',
    'Podsumowanie: 1 nawrót, wykryte wcześniej',
  );

  return steps;
}

function renderForwardChecking(state: S2State): React.ReactNode {
  return (
    <>
      <MapScene
        nodes={state.nodes}
        title="2. Forward checking (sprawdzanie w przód)"
        activeKeys={new Set(state.activeEdgeKeys)}
      />
      <Legend x={16} y={352} items={STANDARD_LEGEND} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — AC-3 jako preprocessing PRZED przeszukiwaniem
// ═════════════════════════════════════════════════════════════════════════

interface S3State {
  nodes: Record<VarId, NodeVisual>;
  activeEdgeKeys: string[];
  currentArc?: [VarId, VarId];
  queueRemaining: number;
  requeueNote?: string;
}

function buildAC3Steps(): Step<S3State>[] {
  const steps: Step<S3State>[] = [];
  const nodes = initialNodes();

  const push = (
    narration: string,
    caption: string,
    opts: { activeEdgeKeys?: string[]; currentArc?: [VarId, VarId]; queueRemaining: number; requeueNote?: string },
  ) => {
    steps.push({
      state: {
        nodes: cloneNodes(nodes),
        activeEdgeKeys: opts.activeEdgeKeys ?? [],
        currentArc: opts.currentArc,
        queueRemaining: opts.queueRemaining,
        requeueNote: opts.requeueNote,
      },
      narration,
      caption,
    });
  };

  push(
    'Teraz coś innego: AC-3 (algorytm wymuszania spójności łukowej) jako PREPROCESSING — uruchamiany ' +
      'PRZED jakimkolwiek przeszukiwaniem, na w pełni nieprzypisanej mapie. To NIE jest przeszukiwanie — ' +
      'żadna zmienna nie dostaje wartości. To czysta propagacja: usuwanie z dziedzin wartości, które nie ' +
      'MOGĄ już należeć do żadnego rozwiązania. Zmienna Xi jest spójna łukowo względem Xj, gdy każda ' +
      'wartość w Di ma "wsparcie" — jakąś zgodną z więzem wartość w Dj.',
    'Start (preprocessing, brak przypisań)',
    { queueRemaining: 18 },
  );

  push(
    'Algorytm utrzymuje KOLEJKĘ skierowanych łuków (Xi, Xj) — po DWA łuki na każdą krawędź grafu (bo ' +
      'spójność Xi względem Xj to inna sprawa niż spójność Xj względem Xi). 9 krawędzi × 2 kierunki = 18 ' +
      'łuków na starcie (T nie ma żadnych krawędzi, więc nie generuje ani jednego łuku). Pętla: zdejmij ' +
      'łuk (Xi, Xj) z kolejki, wykonaj REVISE(Xi, Xj) — usuń z Di każdą wartość bez wsparcia w Dj. Jeśli Di ' +
      'faktycznie się skurczyła, dołóż z powrotem do kolejki wszystkie łuki (Xk, Xi) dla sąsiadów Xk — bo ' +
      'ich spójność względem (mniejszej już) Di trzeba sprawdzić na nowo. To właśnie ta pętla dokładania ' +
      'nazywa się PROPAGACJĄ.',
    'Algorytm: REVISE + propagacja',
    { queueRemaining: 18 },
  );

  push(
    'Zdejmujemy pierwszy łuk: (WA, NT). REVISE(WA, NT): dla każdej wartości x w D(WA)={czerwony, zielony, ' +
      'niebieski} szukamy jakiejś wartości y≠x w D(NT)={czerwony, zielony, niebieski}. Dla x=czerwony: ' +
      'wspiera go np. zielony. Dla x=zielony: wspiera go np. czerwony. Dla x=niebieski: wspiera go np. ' +
      'czerwony. KAŻDA wartość ma wsparcie — REVISE nic nie usuwa z D(WA).',
    'REVISE(WA, NT): brak zmian',
    { activeEdgeKeys: [edgeKey('WA', 'NT')], currentArc: ['WA', 'NT'], queueRemaining: 17 },
  );

  push(
    'Zdejmujemy (NT, WA) — DRUGI, ODWROTNY kierunek tej samej krawędzi. To nie jest zbędne powtórzenie: ' +
      'spójność łukowa jest z definicji kierunkowa, więc trzeba sprawdzić D(NT) względem D(WA) OSOBNO od ' +
      'D(WA) względem D(NT). W tym konkretnym przypadku wynik jest taki sam (bez zmian) — ale ogólnie nie ' +
      'musiałby być, dlatego algorytm nigdy nie pomija żadnego kierunku.',
    'REVISE(NT, WA): brak zmian',
    { activeEdgeKeys: [edgeKey('WA', 'NT')], currentArc: ['NT', 'WA'], queueRemaining: 16 },
  );

  push(
    'Przeskakujemy do łuku dotykającego SA — regionu o najwyższym stopniu w grafie (5 sąsiadów: WA, NT, Q, ' +
      'NSW, V). Nawet dla tak silnie połączonego węzła REVISE(SA, Q) niczego nie usuwa: dopóki D(Q) ma 3 ' +
      'elementy, każda z 3 wartości w D(SA) ma gdzie się "podeprzeć". Wysoki stopień węzła SA sam w sobie ' +
      'NIE wystarcza, żeby spójność łukowa cokolwiek wykryła.',
    'REVISE(SA, Q): brak zmian',
    { activeEdgeKeys: [edgeKey('SA', 'Q')], currentArc: ['SA', 'Q'], queueRemaining: 15 },
  );

  push(
    'REVISE(Q, SA) — odwrotny kierunek. Znowu bez zmian, z tego samego powodu (obie dziedziny mają wciąż ' +
      'po 3 elementy).',
    'REVISE(Q, SA): brak zmian',
    { activeEdgeKeys: [edgeKey('SA', 'Q')], currentArc: ['Q', 'SA'], queueRemaining: 14 },
  );

  push(
    'Przewijamy do przodu: pozostałe 14 łuków (WA-SA, NT-SA, NT-Q, SA-NSW, SA-V, Q-NSW, NSW-V — każdy w ' +
      'obu kierunkach) przechodzą DOKŁADNIE tę samą kontrolę i dają DOKŁADNIE ten sam wynik: żadna wartość ' +
      'nie traci wsparcia, bo dopóki żadna sąsiadująca dziedzina nie skurczyła się poniżej 2 elementów, ' +
      'więz "≠" zawsze zostawia co najmniej jedną wspierającą wartość. Kolejka opróżnia się do zera bez ' +
      'ANI JEDNEGO usunięcia.',
    'Pozostałe 14 łuków: bez zmian',
    { queueRemaining: 0 },
  );

  push(
    'Punkt stały osiągnięty — kolejka jest pusta. Wynik: WSZYSTKIE dziedziny są DOKŁADNIE takie same jak ' +
      'na starcie, {czerwony, zielony, niebieski} dla każdej z 7 zmiennych (T nigdy nawet nie trafiła do ' +
      'kolejki — 0 krawędzi, 0 łuków). AC-3 formalnie "zakończył pracę z sukcesem" (mapa jest spójna ' +
      'łukowo), ale kompletnie NIC nie zawęził.',
    'Punkt stały: 0 usunięć, wszystkie dziedziny pełne',
    { queueRemaining: 0 },
  );

  push(
    'Dlaczego to się w ogóle mogło zdarzyć? REVISE usuwa wartość x z Di TYLKO, gdy x nie ma DOSŁOWNIE ' +
      'żadnego wsparcia w Dj. Przy 3-elementowej dziedzinie i więzie "≠", każda pojedyncza wartość ZAWSZE ma ' +
      'co najmniej 2 wspierające wartości w sąsiedniej pełnej dziedzinie. To koryguje częstą pomyłkę: ' +
      '"propagacja ograniczeń zawsze coś skraca" — NIE zawsze. Spójność łukowa (2-spójność) to warunek ' +
      'KONIECZNY rozwiązywalności, ale nie WYSTARCZAJĄCY, i na w pełni nieprzypisanym, symetrycznym ' +
      'problemie może nie wykryć niczego, mimo że sama mapa (jak wiemy z poprzednich scenariuszy) ma ' +
      'nietrywialne rozwiązanie.',
    'Wgląd: dlaczego zero usunięć?',
    { queueRemaining: 0 },
  );

  push(
    'Przypomnij sobie Scenariusz 2: dopiero PO przypisaniu WA i NT dziedzina SA skurczyła się do ' +
      'pojedynczej wartości {niebieski} — i to WŁAŚNIE wtedy AC-3 miałby się czym "zająć". Gdyby uruchomić ' +
      'REVISE na dziedzinach, które są już częściowo zawężone przez rzeczywiste przypisania, zaczęłoby to ' +
      'realnie coś przycinać. Dokładnie to robi MAC (Maintaining Arc Consistency) w następnym scenariuszu: ' +
      'łączy tę samą technikę propagacji z przeszukiwaniem, zamiast uruchamiać ją raz, w oderwaniu od ' +
      'jakiejkolwiek decyzji.',
    'Zapowiedź: propagacja + przeszukiwanie = MAC',
    { queueRemaining: 0 },
  );

  return steps;
}

function renderAC3(state: S3State): React.ReactNode {
  return (
    <>
      <MapScene
        nodes={state.nodes}
        title="3. AC-3 — spójność łukowa jako preprocessing"
        activeKeys={new Set(state.activeEdgeKeys)}
      />
      <QueuePanel currentArc={state.currentArc} queueRemaining={state.queueRemaining} note={state.requeueNote} />
      <Legend
        x={16}
        y={340}
        items={[
          { color: '#3b82f6', label: 'Bieżący łuk (Xi, Xj)' },
          { color: '#0f172a', label: 'Kropki = dziedzina' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 4 — MAC (Maintaining Arc Consistency): propagacja + przeszukiwanie
// ═════════════════════════════════════════════════════════════════════════

interface S4State {
  nodes: Record<VarId, NodeVisual>;
  activeEdgeKeys: string[];
  currentArc?: [VarId, VarId];
  queueRemaining: number;
  requeueNote?: string;
}

function buildMACSteps(): Step<S4State>[] {
  const steps: Step<S4State>[] = [];
  const nodes = initialNodes();

  const push = (
    narration: string,
    caption: string,
    opts: { activeEdgeKeys?: string[]; currentArc?: [VarId, VarId]; queueRemaining: number; requeueNote?: string } = {
      queueRemaining: 0,
    },
  ) => {
    steps.push({
      state: {
        nodes: cloneNodes(nodes),
        activeEdgeKeys: opts.activeEdgeKeys ?? [],
        currentArc: opts.currentArc,
        queueRemaining: opts.queueRemaining,
        requeueNote: opts.requeueNote,
      },
      narration,
      caption,
    });
  };

  push(
    'MAC (Maintaining Arc Consistency) = ta sama mapa, ta sama kolejność zmiennych (WA, NT, Q, NSW, V, SA, ' +
      'T), ta sama technika REVISE + kolejka co w AC-3 — ale teraz uruchamiana PO KAŻDYM przypisaniu, ' +
      'ograniczona do łuków, na które to przypisanie realnie wpływa. Kluczowa różnica względem forward ' +
      'checkingu: MAC propaguje TRANZYTYWNIE przez cały graf (jeśli przycięcie zawęzi jakąś dziedzinę do ' +
      'JEDNEJ wartości, MAC wraca i sprawdza DALSZYCH sąsiadów tej zmiennej), a nie tylko bezpośrednich ' +
      'sąsiadów właśnie przypisanej zmiennej.',
    'Start',
  );

  assignVar(nodes, 'WA', 'czerwony');
  pruneDomain(nodes, 'NT', 'czerwony');
  pruneDomain(nodes, 'SA', 'czerwony');
  push(
    'WA = czerwony. Kolejka startowa: (NT,WA), (SA,WA) — łuki od BEZPOŚREDNICH sąsiadów WA. Po ' +
      'przetworzeniu obu: NT traci czerwony → {zielony, niebieski}, SA traci czerwony → {zielony, ' +
      'niebieski}. Żadna z dziedzin nie skurczyła się do pojedynczej wartości, więc kolejka domyka się do ' +
      'zera bez żadnego dodatkowego dokładania. Na tym etapie MAC robi DOKŁADNIE to, co forward checking.',
    'WA=czerwony (jak forward checking)',
    { activeEdgeKeys: [edgeKey('WA', 'NT'), edgeKey('WA', 'SA')], queueRemaining: 0 },
  );

  assignVar(nodes, 'NT', 'zielony');
  pruneDomain(nodes, 'SA', 'zielony');
  pruneDomain(nodes, 'Q', 'zielony');
  push(
    'NT = zielony. Kolejka startowa: (SA,NT), (Q,NT). Po przetworzeniu: SA traci zielony → {niebieski} ' +
      '— JEDNA wartość! Q traci zielony → {czerwony, niebieski}. Do tego miejsca dokładnie to samo zrobiłby ' +
      'forward checking. Ale MAC robi coś więcej: skoro D(SA) właśnie skurczyła się do pojedynczej ' +
      'wartości, MAC dokłada z powrotem do kolejki WSZYSTKIE łuki wychodzące z SA do JEJ pozostałych ' +
      'sąsiadów: (Q,SA), (NSW,SA), (V,SA) — bo teraz, gdy D(SA) jest mniejsza, mogą one wymagać ponownego ' +
      'sprawdzenia. Forward checking KOŃCZY w tym miejscu; MAC dopiero zaczyna.',
    'NT=zielony → SA singleton → kolejka rośnie z powrotem!',
    {
      activeEdgeKeys: [edgeKey('NT', 'SA'), edgeKey('NT', 'Q')],
      queueRemaining: 4,
      requeueNote: '↩ D(SA) skurczyła się do 1 wartości → dołożono z powrotem (Q,SA),(NSW,SA),(V,SA),(WA,SA)',
    },
  );

  pruneDomain(nodes, 'Q', 'niebieski');
  push(
    'Zdejmujemy z kolejki (Q, SA). REVISE(Q, SA): D(SA) to teraz TYLKO {niebieski}, więc niebieski w D(Q) ' +
      'nie ma już żadnego wsparcia (jedyna wartość w D(SA) to właśnie niebieski, a więz wymaga RÓŻNYCH ' +
      'kolorów). Q traci niebieski → zostaje TYLKO {czerwony}! To jest kluczowy moment: forward checking ' +
      'NIGDY by tego nie zrobił, bo to nie jest bezpośrednia konsekwencja przypisania NT — to konsekwencja ' +
      'tego, że SA (sąsiad Q, ale NIE właśnie przypisana zmienna) sama się skurczyła. Forward checking ' +
      'sprawdza tylko wpływ WŁAŚNIE przypisanej zmiennej na jej bezpośrednich sąsiadów i na tym kończy — ' +
      'nie wraca, by sprawdzić dalsze konsekwencje. MAC wraca, i to jest cała różnica. Skoro D(Q) właśnie ' +
      'się skurczyła, MAC dokłada z powrotem do kolejki łuk (NSW, Q).',
    'REVISE(Q,SA) → Q też singleton! (FC by tego nie zrobił)',
    {
      activeEdgeKeys: [edgeKey('SA', 'Q')],
      currentArc: ['Q', 'SA'],
      queueRemaining: 4,
      requeueNote: '↩ D(Q) skurczyła się do 1 wartości → dołożono z powrotem (NSW,Q)',
    },
  );

  pruneDomain(nodes, 'NSW', 'niebieski');
  pruneDomain(nodes, 'V', 'niebieski');
  push(
    'Zdejmujemy (NSW, SA) i (V, SA). D(SA) = {niebieski}, więc oba tracą niebieski: NSW → {czerwony, ' +
      'zielony}, V → {czerwony, zielony}. Zwróć uwagę: NSW i V NIE SĄ NAWET bezpośrednimi sąsiadami NT ' +
      '(dopiero co przypisanej zmiennej) — jedyny ich związek z NT prowadzi przez SA. Forward checking, ' +
      'sprawdzając tylko bezpośrednich sąsiadów NT, zostawiłby obie te dziedziny CAŁKOWICIE nietknięte: ' +
      '{czerwony, zielony, niebieski}. MAC już zawęził obie do dwóch opcji. W kolejce zostają teraz już ' +
      'tylko dwa łuki: trywialny (WA,SA) i wciąż czekający (NSW,Q) z poprzedniego kroku.',
    'NSW, V przycięte — a nie są nawet sąsiadami NT!',
    { activeEdgeKeys: [edgeKey('SA', 'NSW'), edgeKey('SA', 'V')], queueRemaining: 2 },
  );

  pruneDomain(nodes, 'NSW', 'czerwony');
  push(
    'Fala propagacji jeszcze się nie skończyła: zdejmujemy z kolejki łuk (NSW, Q), dołożony z powrotem dwa ' +
      'kroki temu, gdy D(Q) skurczyła się do {czerwony}. REVISE(NSW, Q): D(Q) = {czerwony}, więc czerwony w ' +
      'D(NSW) traci wsparcie. NSW traci czerwony → zostaje TYLKO {zielony}! To już DRUGI poziom propagacji ' +
      'od oryginalnego przypisania NT — łańcuch NT → SA → Q → NSW.',
    'REVISE(NSW,Q) → NSW też singleton! (2. fala)',
    {
      activeEdgeKeys: [edgeKey('Q', 'NSW')],
      currentArc: ['NSW', 'Q'],
      queueRemaining: 2,
      requeueNote: '↩ D(NSW) skurczyła się → dołożono z powrotem (V,NSW)',
    },
  );

  pruneDomain(nodes, 'V', 'zielony');
  push(
    'I jeszcze jedna fala: skoro D(NSW) skurczyła się do {zielony}, łuk (V, NSW) trafia z powrotem do ' +
      'kolejki. REVISE(V, NSW): zielony w D(V) traci wsparcie (D(NSW)={zielony}). V traci zielony → zostaje ' +
      'TYLKO {czerwony}! Łańcuch propagacji, który zaczął się od JEDNEGO przypisania (NT=zielony), właśnie ' +
      'dotarł do najdalej położonej zmiennej w tej gałęzi grafu — trzy "przeskoki" dalej (NT→SA→Q→NSW→V). ' +
      'Ostatnie sprawdzenie (SA,V) niczego już nie zmienia — kolejka domyka się do zera.',
    'REVISE(V,NSW) → V też singleton! (3. fala)',
    { activeEdgeKeys: [edgeKey('NSW', 'V')], currentArc: ['V', 'NSW'], queueRemaining: 0 },
  );

  push(
    'Punkt stały osiągnięty po zaledwie DWÓCH prawdziwych decyzjach (WA, NT). Efekt: SA={niebieski}, ' +
      'Q={czerwony}, NSW={zielony}, V={czerwony} — KAŻDA z pozostałych zmiennych kontynentalnych ma już ' +
      'dokładnie JEDNĄ legalną wartość. Nie zgadywaliśmy niczego więcej — cały dalszy wynik jest już ' +
      'zdeterminowany przez propagację.',
    'Punkt stały: SA, Q, NSW, V — wszystkie singleton!',
    { queueRemaining: 0 },
  );

  push(
    'Dla porównania: w Scenariuszu 2 (forward checking), po DOKŁADNIE tych samych dwóch przypisaniach ' +
      '(WA=czerwony, NT=zielony), dziedziny wyglądały tak: SA={niebieski} (identycznie), ale Q={czerwony, ' +
      'niebieski} (wciąż DWIE opcje), NSW={czerwony, zielony, niebieski} (WCIĄŻ PEŁNA), V={czerwony, ' +
      'zielony, niebieski} (WCIĄŻ PEŁNA). Dlatego forward checking musiało jeszcze zgadywać wartość Q — i ' +
      'akurat trafiło najpierw na złą (niebieski), co doprowadziło do ślepego zaułka i jednego nawrotu. MAC ' +
      'nigdy nie miało tego problemu: złej opcji dla Q po prostu już nie było w jej dziedzinie, zanim ' +
      'ktokolwiek próbował ją przypisać.',
    'Porównanie: FC miałoby tu wciąż 2+3+3 opcje',
    { queueRemaining: 0 },
  );

  assignVar(nodes, 'Q', 'czerwony');
  assignVar(nodes, 'NSW', 'zielony');
  assignVar(nodes, 'V', 'czerwony');
  assignVar(nodes, 'SA', 'niebieski');
  push(
    'Teraz wystarczy formalnie "przypisać" Q, NSW, V i SA w ustalonej kolejności — każda ma już dokładnie ' +
      'JEDNĄ opcję w swojej dziedzinie, więc żadna z tych czterech decyzji nie wymaga próby ani ewentualnego ' +
      'nawrotu. Zero zgadywania, zero ryzyka porażki: propagacja MAC już wcześniej rozstrzygnęła je za nas.',
    'Q, NSW, V, SA — przypisania wymuszone',
  );

  assignVar(nodes, 'T', 'czerwony');
  push(
    'T (Tasmania) — jak zawsze, zero więzów, więc dowolny kolor jest legalny. Rozwiązanie kompletne: ' +
      'WA=czerwony, NT=zielony, SA=niebieski, Q=czerwony, NSW=zielony, V=czerwony, T=czerwony — ten sam ' +
      'wynik, co w Scenariuszu 2, ale osiągnięty z ZEREM nawrotów (forward checking potrzebował jednego, ' +
      'baseline z Scenariusza 1 utknął na wiele wasted prób).',
    'T = czerwony — rozwiązanie, ZERO nawrotów!',
  );

  push(
    'Podsumowanie liczbowe: baseline (Scenariusz 1) odkrywa awarię dopiero przy 6. zmiennej i musi ' +
      'wielokrotnie nawracać. Forward checking (Scenariusz 2) wykrywa ją po 3. przypisaniu i potrzebuje 1 ' +
      'nawrotu. MAC wykrywa dokładnie tę samą strukturę problemu jeszcze wcześniej — a w tym konkretnym ' +
      'przebiegu w ogóle nie musi zgadywać, bo transytywna propagacja przez węzeł-hub SA (stopień 5) ' +
      'rozstrzyga wszystko z góry. To pokazuje ogólną zasadę: im silniej połączony węzeł (jak SA), tym ' +
      'więcej zyskuje propagacja, która "widzi" dalej niż tylko bezpośrednich sąsiadów.',
    'Podsumowanie: baseline → FC → MAC',
  );

  return steps;
}

function renderMAC(state: S4State): React.ReactNode {
  return (
    <>
      <MapScene
        nodes={state.nodes}
        title="4. MAC — propagacja tranzytywna + przeszukiwanie"
        activeKeys={new Set(state.activeEdgeKeys)}
      />
      <QueuePanel currentArc={state.currentArc} queueRemaining={state.queueRemaining} note={state.requeueNote} />
      <Legend
        x={16}
        y={340}
        items={[
          { color: '#3b82f6', label: 'Bieżący łuk (Xi, Xj)' },
          { color: '#0f172a', label: 'Kropki = dziedzina' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 5 — Spójność wyższego rzędu i redukcja grafu do drzewa
// ═════════════════════════════════════════════════════════════════════════

interface S5State {
  nodes: Record<VarId, NodeVisual>;
  cycleEdgeKeys: string[];
  activeEdgeKeys: string[];
  hideVar?: VarId;
}

function buildTreeReductionSteps(): Step<S5State>[] {
  const steps: Step<S5State>[] = [];
  const nodes = initialNodes();

  const push = (
    narration: string,
    caption: string,
    opts: { cycleEdgeKeys?: string[]; activeEdgeKeys?: string[]; hideVar?: VarId } = {},
  ) => {
    steps.push({
      state: {
        nodes: cloneNodes(nodes),
        cycleEdgeKeys: opts.cycleEdgeKeys ?? [],
        activeEdgeKeys: opts.activeEdgeKeys ?? [],
        hideVar: opts.hideVar,
      },
      narration,
      caption,
    });
  };

  const triangle1: string[] = [edgeKey('WA', 'NT'), edgeKey('NT', 'SA'), edgeKey('WA', 'SA')];
  const triangle2: string[] = [edgeKey('SA', 'Q'), edgeKey('Q', 'NSW'), edgeKey('SA', 'NSW')];
  const triangle3: string[] = [edgeKey('SA', 'NSW'), edgeKey('NSW', 'V'), edgeKey('SA', 'V')];
  const pathEdges: string[] = [edgeKey('WA', 'NT'), edgeKey('NT', 'Q'), edgeKey('Q', 'NSW'), edgeKey('NSW', 'V')];

  push(
    'Podsumowanie dotychczasowej drogi: FC, AC-3 i MAC używały wyłącznie SPÓJNOŚCI ŁUKOWEJ, czyli ' +
      'sprawdzania PAR zmiennych naraz (2-spójność). Zostają dwa powiązane pytania: (a) czy istnieje coś ' +
      'SILNIEJSZEGO niż spójność łukowa? (b) czy da się wykorzystać sam KSZTAŁT grafu ograniczeń, żeby ' +
      'przeszukiwanie było jeszcze prostsze — niezależnie od tego, jakiej propagacji użyjemy?',
    'Start: dwa nowe pytania',
  );

  push(
    'Formalnie: k-spójność mówi, że dla DOWOLNEGO spójnego przypisania wartości do dowolnych k−1 zmiennych, ' +
      'zawsze istnieje wartość dla dowolnej k-tej zmiennej, spójna ze wszystkimi. 1-spójność (spójność ' +
      'węzłowa) dotyczy pojedynczej zmiennej i jej własnych więzów unarnych (tu ich nie ma). 2-spójność to ' +
      'dokładnie spójność łukowa, której używaliśmy do tej pory. 3-spójność to tzw. spójność ścieżkowa ' +
      '(path consistency) — dotyczy już PAR zmiennych naraz.',
    'Definicja: k-spójność',
  );

  push(
    'Konkretna ilustracja "ślepej plamki" spójności łukowej: weźmy trójkąt WA–NT–SA (to prawdziwy cykl w ' +
      'naszym grafie — podświetlony na pomarańczowo). Wyobraź sobie hipotetycznie, że dziedzina każdej z ' +
      'tych trzech zmiennych miałaby tylko DWA kolory zamiast trzech. Każda PARA osobno (WA i NT, NT i SA, ' +
      'WA i SA) byłaby wtedy nadal spójna łukowo — dla dowolnej wartości jednej zawsze istnieje wspierająca ' +
      'wartość drugiej. A jednak CAŁY trójkąt na raz byłby niespełnialny: z dwoma kolorami nie da się ' +
      'pokolorować nieparzystego cyklu tak, by wszystkie trzy wierzchołki się różniły. Spójność łukowa tego ' +
      'NIE wykryje — każda dziedzina zostałaby pełna na zawsze, mimo globalnej sprzeczności. Dopiero ' +
      '3-spójność (sprawdzanie PAR, nie pojedynczych wartości) by to ujawniła.',
    'Przykład: 2-spójność ma ślepą plamkę',
    { cycleEdgeKeys: triangle1 },
  );

  push(
    'Silna k-spójność oznacza j-spójność dla WSZYSTKICH j ≤ k jednocześnie. Im wyższe k, tym silniejsza ' +
      'gwarancja — przy dostatecznie wysokim k (k = liczba zmiennych) spójność gwarantuje w ogóle brak ' +
      'nawrotów. Cena: sprawdzanie k-elementowych krotek zmiennych rośnie znacznie szybciej niż sprawdzanie ' +
      'samych par — dlatego w praktyce niemal zawsze zatrzymujemy się na k=2 (spójność łukowa) i ' +
      'nadrabiamy resztę przeszukiwaniem, zamiast płacić za k=3 lub więcej. To jest praktyczny kompromis, ' +
      'nie przypadek.',
    'Silna k-spójność: więcej mocy, więcej kosztu',
  );

  push(
    'Druga, niezależna idea: spójrz na CAŁY graf ograniczeń mapy. Widać w nim trzy cykle, i wszystkie trzy ' +
      'przechodzą przez SA: trójkąt WA–NT–SA, trójkąt SA–Q–NSW oraz trójkąt SA–NSW–V. To właśnie te cykle są ' +
      'jednym z powodów, dla których w Scenariuszu 3 sama spójność łukowa niczego nie potrafiła wykluczyć — ' +
      'w grafie BEZ cykli (drzewie) spójność łukowa działa dużo mocniej, jak zobaczymy za chwilę.',
    'Graf ma 3 cykle — wszystkie przez SA',
    { cycleEdgeKeys: [...triangle1, ...triangle2, ...triangle3] },
  );

  {
    const highlighted = cloneNodes(nodes);
    highlighted.SA.status = 'active';
    steps.push({
      state: { nodes: highlighted, cycleEdgeKeys: [...triangle1, ...triangle2, ...triangle3], activeEdgeKeys: [] },
      narration:
        'Zbiór przecięcia cykli (cycle cutset) to najmniejszy zbiór zmiennych, których USUNIĘCIE sprawia, ' +
        'że reszta grafu staje się acykliczna (drzewem). Tutaj wystarczy JEDNA zmienna: {SA} — bo SA ma ' +
        'stopień 5 (sąsiaduje z WA, NT, Q, NSW, V) i uczestniczy dosłownie w KAŻDYM cyklu tego grafu. To nie ' +
        'przypadek: SA to geograficzny "hub" mapy Australii.',
      caption: 'Cycle cutset = {SA} (rozmiar 1!)',
    });
  }

  {
    const nodes2 = cloneNodes(nodes);
    nodes2.SA = { domain: [], assigned: 'niebieski', status: 'removed' };
    Object.assign(nodes, nodes2);
    push(
      'Warunkujemy na SA (cutset conditioning): ustalamy SA = niebieski. W ogólnym algorytmie trzeba by po ' +
        'kolei wypróbować wszystkie wartości z dziedziny cutsetu (tu: 3 kolory) — wybieramy niebieski, bo z ' +
        'poprzednich scenariuszy wiemy, że prowadzi do rozwiązania. SA (razem ze wszystkimi pięcioma jej ' +
        'krawędziami) zostaje "wycięta" z grafu — zaznaczona na szaro, przekreślona.',
      'Warunkujemy: SA = niebieski, usuwamy z grafu',
      { hideVar: 'SA' },
    );
  }

  {
    const nodes2 = cloneNodes(nodes);
    for (const v of ['WA', 'NT', 'Q', 'NSW', 'V'] as VarId[]) {
      nodes2[v].domain = nodes2[v].domain.filter((c) => c !== 'niebieski');
    }
    Object.assign(nodes, nodes2);
    push(
      'To, co zostaje: krawędzie WA–NT, NT–Q, Q–NSW, NSW–V — czyli prosta ŚCIEŻKA, szczególny przypadek ' +
        'drzewa, bez ŻADNEGO cyklu. Każda krawędź dotykająca SA zniknęła razem z nią. Ale uwaga: więz ' +
        '"≠ SA" nadal obowiązuje każdego z pięciu byłych sąsiadów SA — po prostu zamienił się z więzu ' +
        'BINARNEGO w więz UNARNY (bo SA ma już ustaloną wartość). Dlatego WA, NT, Q, NSW i V tracą teraz ' +
        'niebieski ze swoich dziedzin — to bezpośredni skutek warunkowania, widoczny jako zniknięta kropka ' +
        'pod każdym z nich.',
      'Bez SA: prosta ŚCIEŻKA (drzewo!) + osobna T',
      { activeEdgeKeys: pathEdges, hideVar: 'SA' },
    );
  }

  push(
    'Dlaczego to tak bardzo pomaga: dla CSP o strukturze DRZEWA (żadnego cyklu) istnieje algorytm, który ' +
      'gwarantuje znalezienie rozwiązania BEZ JEDNEGO nawrotu, w czasie liniowym. Krok 1: ustal korzeń i ' +
      'uporządkuj węzły tak, by rodzic zawsze poprzedzał dziecko (tu: WA→NT→Q→NSW→V). Krok 2: przejście ' +
      'WSTECZ (od liści do korzenia) — dla każdej pary (dziecko, rodzic) wykonaj REVISE(dziecko, rodzic); ' +
      'brak cykli gwarantuje, że wystarczy JEDNO takie przejście, bez żadnego dokładania z powrotem do ' +
      'kolejki. Krok 3: przejście W PRZÓD (od korzenia do liści) — przypisuj wartości; każda pozostała w ' +
      'dziedzinie wartość jest już gwarantowanie spójna. Złożoność: O(n · d²) — LINIOWA względem liczby ' +
      'zmiennych n, zamiast wykładniczej O(d^n) ogólnego przeszukiwania z nawrotami.',
    'Algorytm dla drzew: liniowy, bez nawrotów',
    { activeEdgeKeys: pathEdges, hideVar: 'SA' },
  );

  {
    assignVar(nodes, 'WA', 'czerwony');
    assignVar(nodes, 'NT', 'zielony');
    assignVar(nodes, 'Q', 'czerwony');
    assignVar(nodes, 'NSW', 'zielony');
    assignVar(nodes, 'V', 'czerwony');
    assignVar(nodes, 'T', 'czerwony');
    push(
      'Rozwiązujemy tę ścieżkę: naprzemiennie czerwony/zielony wzdłuż WA→NT→Q→NSW→V (WA=czerwony, ' +
        'NT=zielony, Q=czerwony, NSW=zielony, V=czerwony) — ani razu nie trzeba się cofnąć, bo drzewo (a ' +
        'ścieżka to jego najprostsza postać) to gwarantuje. Wraz z SA=niebieski daje to PEŁNE, poprawne ' +
        'rozwiązanie całej mapy. T (Tasmania) to skrajny, zdegenerowany przypadek drzewa: pojedynczy węzeł, ' +
        'zero krawędzi, zero więzów — jest spójna z KAŻDYM możliwym przypisaniem reszty mapy, bez ' +
        'wykonywania choćby jednego sprawdzenia. Przypisujemy T=czerwony (dowolnie).',
      'Rozwiązanie drzewa: 0 nawrotów, T trywialna',
      { activeEdgeKeys: pathEdges, hideVar: 'SA' },
    );
  }

  push(
    'Całość: baseline (Scenariusz 1) odkrywa błąd późno i marnuje pracę na ślepo. Forward checking ' +
      '(Scenariusz 2) patrzy jeden krok w przód i wykrywa problemy wcześniej, ale tylko lokalnie. AC-3 ' +
      '(Scenariusz 3) pokazuje, że sama propagacja bez przeszukiwania bywa bezsilna. MAC (Scenariusz 4) ' +
      'łączy propagację z przeszukiwaniem transytywnie i potrafi rozstrzygnąć niemal wszystko z góry. ' +
      'Spójność wyższego rzędu i redukcja do drzewa (ten scenariusz) pokazują dwie KOMPLEMENTARNE drogi do ' +
      'jeszcze silniejszych gwarancji: silniejsza (droższa) konsystencja ALBO wykorzystanie kształtu grafu ' +
      '(taniej, ale tylko gdy struktura na to pozwala). Uwaga na końcu: graf ograniczeń CSP (i jego ' +
      'redukcja do drzewa) to struktura zupełnie INNA niż drzewo przeszukiwania z backtrackingu (węzły = ' +
      'częściowe przypisania) czy drzewo decyzyjne z uczenia maszynowego (węzły = testy na atrybutach) — ' +
      'trzy różne struktury, celowo podobnie nazwane, ale służące zupełnie różnym celom.',
    'Podsumowanie całego tematu',
    { activeEdgeKeys: pathEdges, hideVar: 'SA' },
  );

  return steps;
}

function renderTreeReduction(state: S5State): React.ReactNode {
  return (
    <>
      <MapScene
        nodes={state.nodes}
        title="5. Spójność wyższego rzędu i redukcja grafu do drzewa"
        activeKeys={new Set(state.activeEdgeKeys)}
        cycleKeys={new Set(state.cycleEdgeKeys)}
        hideVar={state.hideVar}
      />
      <Legend
        x={16}
        y={340}
        items={[
          { color: '#f97316', label: 'Krawędź w cyklu' },
          { color: '#3b82f6', label: 'Krawędź drzewa (po redukcji)' },
          { color: '#94a3b8', label: 'Węzeł usunięty (warunkowany)' },
        ]}
      />
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────

const theory = (
  <div>
    <h3>Wstęp: CSP na jednym przykładzie od początku do końca</h3>
    <p>
      Problem spełniania ograniczeń (<em>Constraint Satisfaction Problem</em>, CSP) to trójka: zbiór{' '}
      <strong>zmiennych</strong> (tu: regiony Australii — WA, NT, SA, Q, NSW, V, T), <strong>dziedzina</strong>{' '}
      możliwych wartości dla każdej z nich (tu: {'{'}czerwony, zielony, niebieski{'}'}) oraz zbiór{' '}
      <strong>więzów (ograniczeń)</strong> między nimi (tu: sąsiadujące regiony muszą mieć różne kolory).
      Więzy binarne (między parą zmiennych) rysuje się jako <strong>graf ograniczeń</strong>: węzły to
      zmienne, krawędzie to więzy. Ten temat prowadzi pięć powiązanych technik na DOKŁADNIE tej samej mapie,
      żeby dało się bezpośrednio porównać, ile pracy każda z nich oszczędza względem poprzedniej.
    </p>
    <p>
      Na marginesie, dla porządku: więzy dzielimy na <strong>absolutne (twarde)</strong> — muszą być
      spełnione, ich spełnienie definiuje <em>przypisanie spójne (kompletne)</em>, czyli w ogóle jakiekolwiek
      poprawne rozwiązanie — oraz <strong>preferowane (miękkie)</strong> — im więcej ich spełnimy, tym{' '}
      <em>lepsze (bardziej optymalne)</em> rozwiązanie. W kolorowaniu mapy używamy wyłącznie więzów twardych.
    </p>

    <h3>1. Backtracking bez wnioskowania (punkt wyjścia)</h3>
    <p>
      Zwykłe przeszukiwanie z powrotami przypisuje zmienne jedna po drugiej, sprawdzając więzy TYLKO
      względem sąsiadów, którzy są już przypisani. Problem: błąd popełniony wcześnie (np. zły wybór dla Q)
      może zostać wykryty dopiero wiele przypisań później (przy SA) — cała praca między tymi dwoma momentami
      okazuje się zmarnowana. To jest właśnie to, co wizualizacja obok pokazuje na macierzystym przykładzie.
    </p>

    <h3>2. Sprawdzanie w przód (forward checking)</h3>
    <p>
      Natychmiast po każdym przypisaniu usuwamy przypisaną wartość z dziedzin WSZYSTKICH nieprzypisanych
      BEZPOŚREDNICH sąsiadów. Jeśli jakaś dziedzina staje się pusta, wiemy o porażce od razu — nie trzeba
      czekać, aż algorytm dotrze do tej zmiennej. To wciąż tylko jeden "poziom" propagacji: forward checking
      nigdy nie sprawdza konsekwencji drugiego rzędu (czy przycięty sąsiad sam z kolei przycina KOLEJNYCH
      sąsiadów).
    </p>

    <h3>3. Spójność łukowa (arc consistency) i algorytm AC-3</h3>
    <p>
      Zmienna <Tex math="X_i" /> jest spójna łukowo względem <Tex math="X_j" />, gdy:
    </p>
    <Tex math="\forall x \in D_i \;\; \exists y \in D_j : (x, y) \text{ spełnia więz między } X_i, X_j" block />
    <p>
      AC-3 utrzymuje kolejkę skierowanych łuków (po dwa na każdą krawędź grafu — spójność jest kierunkowa) i
      w pętli wykonuje REVISE:
    </p>
    <Tex math="\text{REVISE}(X_i, X_j): \text{ usuń z } D_i \text{ każde } x \text{ bez wspierającego } y \in D_j" block />
    <p>
      Jeśli <Tex math="D_i" /> faktycznie się skurczyła, z powrotem dokładamy do kolejki wszystkie łuki{' '}
      <Tex math="(X_k, X_i)" /> dla sąsiadów <Tex math="X_k" /> — to jest właśnie{' '}
      <strong>propagacja</strong>. Uruchomiony jako preprocessing PRZED jakimkolwiek przypisaniem, AC-3 dla
      mapy Australii <strong>nie usuwa niczego</strong> — każda wartość w każdej pełnej, 3-elementowej
      dziedzinie ma zawsze co najmniej dwie wspierające wartości u sąsiada. Spójność łukowa to warunek{' '}
      <strong>konieczny</strong>, ale nie <strong>wystarczający</strong> rozwiązywalności.
    </p>

    <h3>4. MAC (Maintaining Arc Consistency)</h3>
    <p>
      MAC łączy dokładnie ten sam mechanizm REVISE + kolejka z przeszukiwaniem: po każdym przypisaniu
      uruchamia propagację ograniczoną do łuków, na które to przypisanie wpływa — ale, w odróżnieniu od
      forward checkingu, PROPAGUJE DALEJ: jeśli propagacja zawęzi jakąś dziedzinę do pojedynczej wartości,
      MAC wraca i sprawdza kolejnych sąsiadów TEJ zmiennej, nawet jeśli nie sąsiadują bezpośrednio z właśnie
      przypisaną zmienną. Efekt bywa dramatyczny: w naszym przykładzie propagacja przez węzeł-hub SA (stopień
      5) rozstrzyga wartości aż czterech innych zmiennych po zaledwie dwóch realnych decyzjach, bez ani
      jednego nawrotu.
    </p>

    <h3>5a. Spójność wyższego rzędu (k-spójność)</h3>
    <Tex
      math="k\text{-spójność: } \forall\, X_{i_1},\ldots,X_{i_{k-1}} \text{ (dowolne, spójne)} \;\; \exists\, x_{i_k} \in D_{i_k} \text{ spójne ze wszystkimi}"
      block
    />
    <p>
      Spójność łukowa to dokładnie 2-spójność. 3-spójność (spójność ścieżkowa) sprawdza już PARY zmiennych
      naraz i wykrywa sprzeczności niewidoczne dla samych par (np. nieparzysty cykl przy zbyt małej
      dziedzinie). <strong>Silna k-spójność</strong> oznacza j-spójność dla wszystkich <Tex math="j \le k" />{' '}
      jednocześnie. Więcej mocy kosztuje więcej: sprawdzanie k-elementowych krotek zmiennych rośnie znacznie
      szybciej niż sprawdzanie par, dlatego w praktyce niemal zawsze zatrzymujemy się na k=2.
    </p>

    <h3>5b. Redukcja grafu ograniczeń do drzewa (cutset conditioning)</h3>
    <p>
      Cykle w grafie ograniczeń są jednym z powodów, dla których sama spójność łukowa bywa bezsilna.{' '}
      <strong>Cycle cutset</strong> to minimalny zbiór zmiennych, których usunięcie czyni resztę grafu
      acykliczną (drzewem) — dla mapy Australii wystarczy pojedyncza zmienna {'{SA}'}, bo to węzeł-hub
      należący do każdego cyklu. Warunkując (ustalając wartość) na cutsecie, dla KAŻDEJ jego możliwej
      wartości rozwiązujemy pozostałe, już drzewiaste, podproblemy:
    </p>
    <Tex math="\text{złożoność ogólna: } O\!\left(d^{\,c}\right) \cdot O\!\left(n \cdot d^2\right)" block />
    <p>
      gdzie <Tex math="c" /> to rozmiar cutsetu, <Tex math="n" /> liczba zmiennych, <Tex math="d" /> rozmiar
      dziedziny. Dla CSP o strukturze drzewa spójność łukowa (jedno przejście liście→korzeń, potem
      przypisanie korzeń→liście) GWARANTUJE rozwiązanie bez jednego nawrotu, w czasie liniowym{' '}
      <Tex math="O(n \cdot d^2)" /> — ogromna różnica względem ogólnego, wykładniczego{' '}
      <Tex math="O(d^n)" /> przeszukiwania z nawrotami. Tasmania (T) to skrajny przypadek: drzewo
      zdegenerowane do jednego węzła, zero więzów, trywialnie spójna zawsze i ze wszystkim.
    </p>

    <h3>Heurystyki wyboru zmiennej i wartości (kontekst egzaminacyjny)</h3>
    <ul>
      <li>
        <strong>MRV / najbardziej ograniczona zmienna</strong> — wybierz do przypisania zmienną o
        NAJMNIEJSZEJ pozostałej dziedzinie. Zasada "fail-fast": jeśli gdzieś czeka porażka, lepiej trafić na
        nią jak najszybciej, zamiast tracić czas na zmienne o wielu opcjach.
      </li>
      <li>
        <strong>Heurystyka stopnia / najbardziej ograniczająca zmienna</strong> — przy remisie MRV (np. na
        starcie, gdy wszystkie dziedziny są pełne) wybierz zmienną o NAJWIĘKSZEJ liczbie więzów do innych
        nieprzypisanych zmiennych (tu: SA, stopień 5).
      </li>
      <li>
        <strong>LCV / najmniej ograniczająca wartość</strong> — dotyczy WARTOŚCI, nie zmiennej: wybierz tę,
        która eliminuje NAJMNIEJ opcji u sąsiadów. Pozornie sprzeczne z MRV (tam "zawężaj szybko", tu
        "zostawiaj szeroko"), ale to dwie różne osie: MRV/stopień porządkują KOLEJNOŚĆ ZMIENNYCH (chcemy
        szybko trafić na porażkę, jeśli ma nastąpić), LCV porządkuje KOLEJNOŚĆ WARTOŚCI (chcemy zmaksymalizować
        szansę na sukces bez nawrotu).
      </li>
    </ul>

    <h3>Częsta pomyłka do skorygowania</h3>
    <ul>
      <li>
        <strong>„Propagacja ograniczeń zawsze coś skraca / rozwiązuje problem"</strong> — nieprawda.
        Scenariusz 3 pokazuje wprost: AC-3 uruchomiony na w pełni nieprzypisanej mapie Australii nie usuwa
        ani jednej wartości. Spójność łukowa to warunek konieczny, nie wystarczający.
      </li>
      <li>
        <strong>„Forward checking i MAC to w zasadzie to samo"</strong> — nieprawda. Forward checking
        przycina WYŁĄCZNIE bezpośrednich, nieprzypisanych sąsiadów właśnie przypisanej zmiennej. MAC
        propaguje TRANZYTYWNIE przez cały graf, ilekroć jakaś dziedzina skurczy się do pojedynczej wartości —
        stąd potrafi wykryć te same konflikty wcześniej i mocniej.
      </li>
      <li>
        <strong>„Spójność łukowa to jedno sprawdzenie na krawędź"</strong> — nieprawda, jest kierunkowa:
        każda krawędź generuje DWA łuki, (Xi,Xj) i (Xj,Xi), sprawdzane osobno.
      </li>
      <li>
        <strong>„Język ograniczeń CSP to STRIPS/PDDL"</strong> — nieprawda. STRIPS/PDDL to języki
        reprezentacji dla PLANOWANIA (osobny wykład, osobny formalizm oparty na operatorach z warunkami i
        efektami) — CSP opisuje się przez zmienne, dziedziny i więzy, nie przez operatory.
      </li>
      <li>
        <strong>Trzy różne „drzewa"</strong> — drzewo przeszukiwania z backtrackingu (węzły = częściowe
        przypisania zmiennych), graf ograniczeń CSP / jego redukcja do drzewa (węzły = zmienne, krawędzie =
        więzy) i drzewo decyzyjne z uczenia maszynowego (węzły = testy na atrybutach) to TRZY różne struktury
        o różnym przeznaczeniu — warto ich nie mylić mimo podobnych nazw.
      </li>
    </ul>

    <h3>Złożoność — podsumowanie</h3>
    <ul>
      <li>Backtracking bez wnioskowania (ogólnie): <Tex math="O(d^n)" /> w najgorszym przypadku.</li>
      <li>AC-3 (preprocessing lub wewnątrz MAC): <Tex math="O(e \cdot d^3)" /> (e = liczba więzów binarnych).</li>
      <li>
        CSP o strukturze drzewa (po redukcji): <Tex math="O(n \cdot d^2)" /> — liniowe, bez nawrotów.
      </li>
      <li>
        Redukcja przez cutset conditioning: <Tex math="O(d^c \cdot n \cdot d^2)" /> — wykładnicze tylko w
        rozmiarze cutsetu <Tex math="c" />, nie w całym <Tex math="n" />.
      </li>
    </ul>

    <h3>Gwarancje</h3>
    <p>
      Żadna z technik propagacji (forward checking, AC-3, MAC) nie zmienia ZBIORU rozwiązań CSP — wszystkie
      są w pełni poprawne (nigdy nie odrzucają wartości, która mogłaby należeć do jakiegoś rozwiązania).
      Różnią się wyłącznie tym, JAK WCZEŚNIE i JAK GŁĘBOKO wykrywają, że dana ścieżka przeszukiwania jest
      skazana na porażkę. Jedyna technika z twardą gwarancją braku nawrotów to rozwiązywanie CSP o strukturze
      drzewa (ew. po redukcji przez cutset conditioning) — i tylko wtedy, gdy struktura grafu na to pozwala.
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '03',
    slug: '03-csp-forward-checking-ac3',
    title: 'CSP na mapie Australii: forward checking → AC-3 → MAC → spójność wyższego rzędu → drzewo',
    category: 'csp-logika-planowanie',
    summary:
      'Pięć chodliwych technik CSP na JEDNEJ ciągłej mapie kolorowania Australii: naiwny backtracking (późne ' +
      'porażki), forward checking (wczesne lokalne wykrywanie), AC-3 (propagacja bez przeszukiwania — i jej ' +
      'granice), MAC (propagacja tranzytywna + przeszukiwanie) oraz spójność wyższego rzędu i redukcja grafu ' +
      'do drzewa (dlaczego kształt problemu czasem eliminuje potrzebę nawrotów w ogóle).',
  },

  theory,

  scenarios: [
    {
      id: 'baseline-backtracking',
      title: '1. Backtracking bez wnioskowania',
      description: 'Ta sama mapa, zero inferencji — porażka wykryta bardzo późno, po pięciu przypisaniach.',
      build: buildBaselineSteps,
      render: (state: S1State) => renderBaseline(state),
    },
    {
      id: 'forward-checking',
      title: '2. Forward checking',
      description: 'Sprawdzanie w przód: przycinanie bezpośrednich sąsiadów — ta sama porażka wykryta 3 kroki wcześniej.',
      build: buildForwardCheckingSteps,
      render: (state: S2State) => renderForwardChecking(state),
    },
    {
      id: 'ac3-preprocessing',
      title: '3. AC-3 (preprocessing)',
      description: 'Czysta propagacja PRZED przeszukiwaniem — i jej zaskakujący brak efektu na tej mapie.',
      build: buildAC3Steps,
      render: (state: S3State) => renderAC3(state),
    },
    {
      id: 'mac',
      title: '4. MAC (propagacja + przeszukiwanie)',
      description: 'Propagacja tranzytywna po każdym przypisaniu — zero nawrotów dzięki węzłowi-hubowi SA.',
      build: buildMACSteps,
      render: (state: S4State) => renderMAC(state),
    },
    {
      id: 'higher-consistency-tree',
      title: '5. Spójność wyższego rzędu i redukcja do drzewa',
      description: 'k-spójność, cycle cutset {SA} i dlaczego drzewiaste CSP rozwiązuje się bez nawrotów, liniowo.',
      build: buildTreeReductionSteps,
      render: (state: S5State) => renderTreeReduction(state),
    },
  ],
};

export default module;

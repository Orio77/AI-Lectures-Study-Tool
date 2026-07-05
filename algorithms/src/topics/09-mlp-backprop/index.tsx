import React from 'react';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { NeuronNode, type NeuronStatus } from '../../sim/primitives/NeuronNode';
import { WeightEdge, type EdgeDirection } from '../../sim/primitives/WeightEdge';
import { Legend } from '../../sim/primitives/Legend';
import { StateBadge } from '../../sim/primitives/StateBadge';

// ═════════════════════════════════════════════════════════════════════════
// JEDNA, KONKRETNA SIEĆ używana we WSZYSTKICH pięciu scenariuszach:
//   2 cechy wejściowe → warstwa ukryta (2 neurony, ReLU) → 1 neuron wyjściowy
//   (sigmoid, klasyfikacja binarna). Wagi, wejścia i etykieta są NA STAŁE
//   ustalone, więc każdy wzór w każdym scenariuszu pokazuje PRAWDZIWE liczby,
//   a nie tylko symbole. Wszystkie wartości poniżej są policzone raz, przy
//   starcie modułu, żeby narracja i panel wzorów zawsze pokazywały dokładnie
//   te same liczby (jedno źródło prawdy).
// ═════════════════════════════════════════════════════════════════════════

const X1 = 1.0;
const X2 = 0.5;
const TARGET = 1; // prawdziwa etykieta (klasa pozytywna) dla tego przykładu

// wagi + bias neuronu ukrytego h1 (wejścia: x1, x2)
const W_H1_X1 = 0.5, W_H1_X2 = -0.6, B_H1 = 0.1;
// wagi + bias neuronu ukrytego h2 (wejścia: x1, x2) — WŁASNY, niezależny zestaw wag
const W_H2_X1 = 0.3, W_H2_X2 = 0.8, B_H2 = -0.2;
// wagi + bias neuronu wyjściowego (wejścia: a_h1, a_h2 — aktywacje warstwy ukrytej!)
const W_OUT_H1 = 0.4, W_OUT_H2 = -0.5, B_OUT = 0.2;

const ETA = 0.1; // współczynnik uczenia dla spadku gradientu (scenariusz 5)

function relu(z: number): number { return Math.max(0, z); }
function reluDeriv(z: number): number { return z > 0 ? 1 : 0; }
function sigmoid(z: number): number { return 1 / (1 + Math.exp(-z)); }
function fmt(n: number, d = 3): string { return n.toFixed(d); }

// ── Przejście w przód (forward pass) ────────────────────────────────────
const Z_H1 = W_H1_X1 * X1 + W_H1_X2 * X2 + B_H1;
const A_H1 = relu(Z_H1);
const Z_H2 = W_H2_X1 * X1 + W_H2_X2 * X2 + B_H2;
const A_H2 = relu(Z_H2);
const Z_OUT = W_OUT_H1 * A_H1 + W_OUT_H2 * A_H2 + B_OUT;
const A_OUT = sigmoid(Z_OUT);

// ── Funkcja straty: binarna entropia krzyżowa (target=1 → L = -ln(a_out)) ─
const LOSS = -(TARGET * Math.log(A_OUT) + (1 - TARGET) * Math.log(1 - A_OUT));

// ── Propagacja wsteczna: reguła łańcuchowa, warstwa po warstwie, od końca ─
const DL_DAOUT = -(TARGET / A_OUT) + (1 - TARGET) / (1 - A_OUT);
const DAOUT_DZOUT = A_OUT * (1 - A_OUT); // pochodna sigmoidy
const DL_DZOUT = DL_DAOUT * DAOUT_DZOUT;

const DL_DWOUTH1 = DL_DZOUT * A_H1; // gradient wagi h1→out
const DL_DWOUTH2 = DL_DZOUT * A_H2; // gradient wagi h2→out
const DL_DBOUT = DL_DZOUT;          // gradient biasu wyjścia

const DL_DAH1 = DL_DZOUT * W_OUT_H1; // błąd propagowany wstecz do h1
const DL_DAH2 = DL_DZOUT * W_OUT_H2; // błąd propagowany wstecz do h2

const DL_DZH1 = DL_DAH1 * reluDeriv(Z_H1);
const DL_DZH2 = DL_DAH2 * reluDeriv(Z_H2);

const DL_DWH1X1 = DL_DZH1 * X1; // gradient wagi x1→h1
const DL_DWH1X2 = DL_DZH1 * X2; // gradient wagi x2→h1
const DL_DBH1 = DL_DZH1;        // gradient biasu h1

const DL_DWH2X1 = DL_DZH2 * X1; // gradient wagi x1→h2
const DL_DWH2X2 = DL_DZH2 * X2; // gradient wagi x2→h2
const DL_DBH2 = DL_DZH2;        // gradient biasu h2

// ── Aktualizacja wag: w ← w − η·∂L/∂w ────────────────────────────────────
const W_OUT_H1_NEW = W_OUT_H1 - ETA * DL_DWOUTH1;
const W_OUT_H2_NEW = W_OUT_H2 - ETA * DL_DWOUTH2;
const B_OUT_NEW = B_OUT - ETA * DL_DBOUT;

const W_H1_X1_NEW = W_H1_X1 - ETA * DL_DWH1X1;
const W_H1_X2_NEW = W_H1_X2 - ETA * DL_DWH1X2;
const B_H1_NEW = B_H1 - ETA * DL_DBH1;

const W_H2_X1_NEW = W_H2_X1 - ETA * DL_DWH2X1;
const W_H2_X2_NEW = W_H2_X2 - ETA * DL_DWH2X2;
const B_H2_NEW = B_H2 - ETA * DL_DBH2;

// ── Weryfikacja: przejście w przód PO aktualizacji wag ──────────────────
const Z_H1_V = W_H1_X1_NEW * X1 + W_H1_X2_NEW * X2 + B_H1_NEW;
const A_H1_V = relu(Z_H1_V);
const Z_H2_V = W_H2_X1_NEW * X1 + W_H2_X2_NEW * X2 + B_H2_NEW;
const A_H2_V = relu(Z_H2_V);
const Z_OUT_V = W_OUT_H1_NEW * A_H1_V + W_OUT_H2_NEW * A_H2_V + B_OUT_NEW;
const A_OUT_V = sigmoid(Z_OUT_V);
const LOSS_V = -(TARGET * Math.log(A_OUT_V) + (1 - TARGET) * Math.log(1 - A_OUT_V));

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNY LAYOUT I RYSOWANIE SIECI — używane przez wszystkie 5 scenariuszy
// ═════════════════════════════════════════════════════════════════════════

const LAYOUT = {
  x1: { x: 90, y: 110 },
  x2: { x: 90, y: 245 },
  h1: { x: 335, y: 85 },
  h2: { x: 335, y: 270 },
  out: { x: 585, y: 175 },
};
const TITLE_Y = 20;
const HEADER_Y = 45;
const FORMULA_X = 16;
const FORMULA_Y = 335;
const FORMULA_W = 668;

interface NodeCfg {
  status: NeuronStatus;
  value?: number;
  z?: number;
  a?: number;
  activationLabel?: string;
}
interface EdgeCfg {
  direction: EdgeDirection;
  active: boolean;
  label?: string;
}
interface NetworkCfg {
  x1: NodeCfg; x2: NodeCfg;
  h1: NodeCfg; h2: NodeCfg;
  out: NodeCfg;
  eX1H1: EdgeCfg; eX1H2: EdgeCfg; eX2H1: EdgeCfg; eX2H2: EdgeCfg;
  eH1O: EdgeCfg; eH2O: EdgeCfg;
  headers?: { input?: string[]; hidden?: string[]; output?: string[] };
}

function renderHeader(x: number, lines: string[]) {
  return (
    <text x={x} y={HEADER_Y} textAnchor="middle" fontSize={10.5} fontWeight="bold" fill="#64748b">
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : 12}>{line}</tspan>
      ))}
    </text>
  );
}

/** Rysuje bazowy diagram sieci (nagłówki kolumn, krawędzie, węzły) — wspólny dla
 *  wszystkich scenariuszy. Każdy scenariusz dostarcza własny NetworkCfg opisujący,
 *  co dokładnie jest w danym kroku widoczne/podświetlone (pełny snapshot stanu). */
function drawNetwork(cfg: NetworkCfg): React.ReactNode {
  const { x1, x2, h1, h2, out } = LAYOUT;
  return (
    <>
      {renderHeader(x1.x, cfg.headers?.input ?? ['WEJŚCIE'])}
      {renderHeader(h1.x, cfg.headers?.hidden ?? ['WARSTWA UKRYTA'])}
      {renderHeader(out.x, cfg.headers?.output ?? ['WYJŚCIE'])}

      <WeightEdge x1={x1.x + 24} y1={x1.y} x2={h1.x - 26} y2={h1.y}
        direction={cfg.eX1H1.direction} active={cfg.eX1H1.active} label={cfg.eX1H1.label} labelT={0.3} labelOffset={-9} />
      <WeightEdge x1={x1.x + 24} y1={x1.y} x2={h2.x - 26} y2={h2.y}
        direction={cfg.eX1H2.direction} active={cfg.eX1H2.active} label={cfg.eX1H2.label} labelT={0.22} labelOffset={11} />
      <WeightEdge x1={x2.x + 24} y1={x2.y} x2={h1.x - 26} y2={h1.y}
        direction={cfg.eX2H1.direction} active={cfg.eX2H1.active} label={cfg.eX2H1.label} labelT={0.22} labelOffset={-11} />
      <WeightEdge x1={x2.x + 24} y1={x2.y} x2={h2.x - 26} y2={h2.y}
        direction={cfg.eX2H2.direction} active={cfg.eX2H2.active} label={cfg.eX2H2.label} labelT={0.3} labelOffset={9} />

      <WeightEdge x1={h1.x + 26} y1={h1.y} x2={out.x - 26} y2={out.y}
        direction={cfg.eH1O.direction} active={cfg.eH1O.active} label={cfg.eH1O.label} labelT={0.58} labelOffset={-11} />
      <WeightEdge x1={h2.x + 26} y1={h2.y} x2={out.x - 26} y2={out.y}
        direction={cfg.eH2O.direction} active={cfg.eH2O.active} label={cfg.eH2O.label} labelT={0.58} labelOffset={11} />

      <NeuronNode x={x1.x} y={x1.y} label="x₁" kind="input" status={cfg.x1.status} value={cfg.x1.value} />
      <NeuronNode x={x2.x} y={x2.y} label="x₂" kind="input" status={cfg.x2.status} value={cfg.x2.value} />
      <NeuronNode x={h1.x} y={h1.y} label="h₁" kind="hidden" status={cfg.h1.status} z={cfg.h1.z} a={cfg.h1.a} activationLabel={cfg.h1.activationLabel} />
      <NeuronNode x={h2.x} y={h2.y} label="h₂" kind="hidden" status={cfg.h2.status} z={cfg.h2.z} a={cfg.h2.a} activationLabel={cfg.h2.activationLabel} />
      <NeuronNode x={out.x} y={out.y} label="ŷ" kind="output" status={cfg.out.status} z={cfg.out.z} a={cfg.out.a} activationLabel={cfg.out.activationLabel} />
    </>
  );
}

interface FormulaLine { note?: string; math: string }

/** Panel wzorów pod diagramem — renderuje listę wzorów LaTeX (przez <Tex>) z
 *  opcjonalnym opisem po lewej. Zawartość pochodzi w 100% ze stanu kroku. */
function FormulaPanel({ lines }: { lines: FormulaLine[] }) {
  if (lines.length === 0) return null;
  return (
    <foreignObject x={FORMULA_X} y={FORMULA_Y} width={FORMULA_W} height={460 - FORMULA_Y - 6}>
      <div style={{ fontSize: 13, color: '#0f172a', lineHeight: 1.55, fontFamily: 'inherit' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ marginBottom: 4, display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
            {l.note && <span style={{ color: '#64748b', fontSize: 11.5, whiteSpace: 'nowrap' }}>{l.note}</span>}
            <Tex math={l.math} />
          </div>
        ))}
      </div>
    </foreignObject>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Architektura: czym różni się wejście, warstwa ukryta i wyjście
// ═════════════════════════════════════════════════════════════════════════
// To jest DOKŁADNIE ta luka, która wywołała ten temat: rozróżnienie że warstwa
// wejściowa NIE liczy niczego (to tylko "gniazdo" na dane), warstwa ukryta
// liczy sumę ważoną i NIELINIOWĄ aktywację żeby budować wewnętrzne cechy, a
// warstwa wyjściowa liczy formalnie to samo (suma ważona + aktywacja), ale jej
// aktywacja ma zupełnie inny CEL: dopasować kształt predykcji do zadania.

interface ArchState {
  focus: 'none' | 'input' | 'hidden' | 'output' | 'all';
  noteInput: boolean;
  noteHidden: boolean;
  noteOutput: boolean;
  formulas: FormulaLine[];
}

function archNodeStatus(focus: ArchState['focus'], layer: 'input' | 'hidden' | 'output'): NeuronStatus {
  if (focus === 'none') return 'idle';
  if (focus === 'all') return 'done';
  const order: Array<'input' | 'hidden' | 'output'> = ['input', 'hidden', 'output'];
  const idx = order.indexOf(layer);
  const focusIdx = order.indexOf(focus);
  if (idx < focusIdx) return 'done';
  if (idx === focusIdx) return 'computing';
  return 'idle';
}

function buildArchSteps(): Step<ArchState>[] {
  return [
    {
      state: { focus: 'none', noteInput: false, noteHidden: false, noteOutput: false, formulas: [] },
      narration:
        'Przez wszystkie pięć scenariuszy tego tematu użyjemy JEDNEJ, małej, konkretnej sieci: 2 cechy ' +
        'wejściowe → warstwa ukryta z 2 neuronami → 1 neuron wyjściowy (klasyfikacja binarna). Zanim ' +
        'policzymy jakąkolwiek liczbę, musimy rozróżnić role trzech warstw — bo to jest dokładnie ten ' +
        'punkt, który najczęściej umyka nawet osobom, które resztę pipeline\'u MLP (propagację, stratę, ' +
        'gradient) rozumieją dobrze: te trzy warstwy NIE robią tej samej rzeczy, mimo że na pierwszy rzut ' +
        'oka wszystkie są "kółkami połączonymi liniami".',
      caption: 'Jedna sieć na cały temat',
    },
    {
      state: { focus: 'input', noteInput: true, noteHidden: false, noteOutput: false, formulas: [] },
      narration:
        'Warstwa wejściowa (węzły narysowane jako przerywane kwadraty, nie koła — to celowe) NIE JEST ' +
        'zbiorem neuronów. Nie ma tu żadnych wag, żadnego biasu, żadnej funkcji aktywacji — węzeł x₁ po ' +
        'prostu PRZECHOWUJE surową wartość cechy i przekazuje ją dalej, bez żadnych obliczeń. Nazwa ' +
        '"neuron wejściowy", której czasem się używa potocznie, jest myląca: sugeruje, że tam coś się ' +
        'liczy, a nie liczy się nic — to tylko "gniazdo" na dane wejściowe.',
      caption: 'Warstwa wejściowa: tylko dane',
    },
    {
      state: {
        focus: 'hidden', noteInput: true, noteHidden: true, noteOutput: false,
        formulas: [
          { note: 'suma ważona (z poprzedniej warstwy):', math: String.raw`z = w_1 x_1 + w_2 x_2 + b` },
          { note: 'aktywacja NIELINIOWA (ReLU):', math: String.raw`a = \text{ReLU}(z) = \max(0, z)` },
        ],
      },
      narration:
        'Neuron warstwy ukrytej robi coś zupełnie innego niż wejście: liczy sumę ważoną poprzedniej warstwy ' +
        'z = Σw·x + b, a POTEM stosuje NIELINIOWĄ funkcję aktywacji a = σ(z). Ta nieliniowość jest kluczowa: ' +
        'gdyby aktywacja była liniowa (albo jej brak), złożenie wielu warstw liniowych ciągle byłoby TYLKO ' +
        'JEDNĄ transformacją liniową — głębokość sieci nie dawałaby żadnej dodatkowej mocy obliczeniowej. ' +
        'To właśnie nieliniowość w warstwie ukrytej pozwala sieci budować WEWNĘTRZNE, WYUCZONE reprezentacje ' +
        'cech, których nie ma wprost w danych wejściowych. W naszym przykładzie wybieramy ReLU: jest tania ' +
        'obliczeniowo, ma pochodną dokładnie 1 dla z>0 (nie "gasi" gradientu tak jak sigmoid, która przy ' +
        'dużych |z| prawie się wypłaszcza i powoduje problem zanikających gradientów), i daje "rzadkie" ' +
        'aktywacje — neuron z z≤0 daje dokładnie 0, czyli jest efektywnie "wyłączony" dla tego wejścia.',
      caption: 'Warstwa ukryta: budowa cech',
    },
    {
      state: {
        focus: 'output', noteInput: true, noteHidden: true, noteOutput: true,
        formulas: [
          { note: 'suma ważona (z warstwy ukrytej!):', math: String.raw`z = v_1 a_{h1} + v_2 a_{h2} + b` },
          { note: 'aktywacja DOPASOWANA DO ZADANIA (sigmoid):', math: String.raw`a=\sigma(z)=\frac{1}{1+e^{-z}}` },
        ],
      },
      narration:
        'Neuron wyjściowy formalnie liczy TĘ SAMĄ operację co neuron ukryty: sumę ważoną plus aktywację. ' +
        'Uwaga na szczegół, który łatwo przeoczyć: jego "wejściem" są aktywacje WARSTWY UKRYTEJ (a_h1, a_h2), ' +
        'nie surowe cechy x. Ale prawdziwa różnica leży w CELU aktywacji: aktywacja warstwy ukrytej ma ' +
        'budować użyteczne cechy wewnętrzne, a aktywacja wyjścia ma UKSZTAŁTOWAĆ finalną predykcję pod ' +
        'konkretne zadanie. Tu robimy klasyfikację binarną, więc używamy sigmoid — ściska z do przedziału ' +
        '(0,1), interpretowanego jako prawdopodobieństwo klasy pozytywnej. Gdyby zadaniem była regresja, ' +
        'użylibyśmy aktywacji liniowej/identycznościowej (bo nie chcemy sztucznie ograniczać zakresu ' +
        'wyniku); gdyby to była klasyfikacja wieloklasowa, użylibyśmy softmax (rozkład prawdopodobieństwa ' +
        'sumujący się do 1 po wielu klasach). To jest DOKŁADNIE ta pomyłka do skorygowania: aktywacja ' +
        'ukryta i aktywacja wyjściowa mogą nawet wyglądać identycznie jako wzór (obie bywają sigmoidem), ale ' +
        'pełnią FUNKCJONALNIE różną rolę — budowanie cech kontra kształtowanie wyniku zadania.',
      caption: 'Warstwa wyjściowa: predykcja',
    },
    {
      state: { focus: 'all', noteInput: true, noteHidden: true, noteOutput: true, formulas: [] },
      narration:
        'Podsumowanie trzech ról obok siebie: (1) WEJŚCIE — brak wag, brak aktywacji, tylko surowe dane x; ' +
        '(2) WARSTWA UKRYTA — waga + bias + aktywacja NIELINIOWA (ReLU) → zadanie: zbudować wewnętrzną ' +
        'reprezentację cech, przydatną do rozwiązania problemu; (3) WYJŚCIE — waga + bias + aktywacja ' +
        'DOPASOWANA DO ZADANIA (sigmoid/softmax/liniowa) → zadanie: przekształcić te cechy w finalną, ' +
        'poprawnie ukształtowaną predykcję. Ten sam matematyczny "przepis" (suma ważona + aktywacja) pojawia ' +
        'się dwa razy, ale za każdym razem służy czemu innemu — to jest sedno różnicy, nie forma wzoru.',
      caption: 'Trzy różne role, jeden przepis',
    },
    {
      state: { focus: 'all', noteInput: true, noteHidden: true, noteOutput: true, formulas: [] },
      narration:
        'Mając jasny podział ról, możemy teraz przepuścić przez tę sieć KONKRETNE liczby i zobaczyć krok po ' +
        'kroku, jak dane faktycznie płyną w przód przez warstwę wejściową, ukrytą i wyjściową — to jest ' +
        'temat kolejnego scenariusza.',
      caption: 'Dalej: liczby',
    },
  ];
}

function renderArch(state: ArchState): React.ReactNode {
  const { x1, x2, h1, h2, out } = LAYOUT;
  const cfg: NetworkCfg = {
    x1: { status: archNodeStatus(state.focus, 'input') },
    x2: { status: archNodeStatus(state.focus, 'input') },
    h1: { status: archNodeStatus(state.focus, 'hidden'), activationLabel: state.noteHidden ? 'ReLU' : undefined },
    h2: { status: archNodeStatus(state.focus, 'hidden'), activationLabel: state.noteHidden ? 'ReLU' : undefined },
    out: { status: archNodeStatus(state.focus, 'output'), activationLabel: state.noteOutput ? 'sigmoid' : undefined },
    eX1H1: { direction: 'forward', active: state.focus === 'hidden' || state.focus === 'output' || state.focus === 'all' },
    eX1H2: { direction: 'forward', active: state.focus === 'hidden' || state.focus === 'output' || state.focus === 'all' },
    eX2H1: { direction: 'forward', active: state.focus === 'hidden' || state.focus === 'output' || state.focus === 'all' },
    eX2H2: { direction: 'forward', active: state.focus === 'hidden' || state.focus === 'output' || state.focus === 'all' },
    eH1O: { direction: 'forward', active: state.focus === 'output' || state.focus === 'all' },
    eH2O: { direction: 'forward', active: state.focus === 'output' || state.focus === 'all' },
    headers: {
      input: state.noteInput ? ['WEJŚCIE', 'dane, NIE neuron'] : ['WEJŚCIE'],
      hidden: state.noteHidden ? ['WARSTWA UKRYTA', 'z→ReLU(z): buduje cechy'] : ['WARSTWA UKRYTA'],
      output: state.noteOutput ? ['WYJŚCIE', 'z→σ(z): kształtuje predykcję'] : ['WYJŚCIE'],
    },
  };

  return (
    <>
      <text x={350} y={TITLE_Y} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Architektura MLP: wejście vs warstwa ukryta vs wyjście
      </text>
      {drawNetwork(cfg)}
      {state.focus === 'input' && (
        <text x={x1.x} y={x1.y + 55} textAnchor="middle" fontSize={10.5} fill="#334155">brak wag, brak aktywacji</text>
      )}
      {state.focus === 'hidden' && (
        <text x={h1.x} y={h2.y + 55} textAnchor="middle" fontSize={10.5} fill="#334155">własne wagi w każdym neuronie</text>
      )}
      {state.focus === 'output' && (
        <text x={out.x} y={out.y + 55} textAnchor="middle" fontSize={10.5} fill="#334155">wejściem są AKTYWACJE h₁, h₂</text>
      )}
      <FormulaPanel lines={state.formulas} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Przejście w przód (forward pass) z konkretnymi liczbami
// ═════════════════════════════════════════════════════════════════════════

interface ForwardState {
  stage: number; // 0..7, patrz FORWARD_CAPTIONS
  zH1?: number; aH1?: number;
  zH2?: number; aH2?: number;
  zOut?: number; aOut?: number;
  formulas: FormulaLine[];
}

function buildForwardSteps(): Step<ForwardState>[] {
  return [
    {
      state: { stage: 0, formulas: [{ note: 'wejście (bez obliczeń):', math: String.raw`x_1 = ${fmt(X1, 1)}, \quad x_2 = ${fmt(X2, 1)}` }] },
      narration:
        `Ustalamy konkretne dane, które będą towarzyszyć nam przez resztę tego tematu: x₁ = ${fmt(X1, 1)}, ` +
        `x₂ = ${fmt(X2, 1)}, a prawdziwa etykieta (do której dążymy) to y = ${TARGET}. Ponieważ te liczby są ` +
        'ustalone raz na zawsze, każdy kolejny wzór — aż do aktualizacji wag w scenariuszu 5 — będzie mógł ' +
        'pokazywać PRAWDZIWY wynik liczbowy, a nie tylko symboliczny kształt równania.',
      caption: 'Konkretne dane wejściowe',
    },
    {
      state: {
        stage: 1, zH1: Z_H1,
        formulas: [{ note: 'ważona suma h₁:', math: String.raw`z_{h1} = ${fmt(W_H1_X1, 2)}\cdot ${fmt(X1, 1)} + (${fmt(W_H1_X2, 2)})\cdot ${fmt(X2, 1)} + ${fmt(B_H1, 2)} = ${fmt(Z_H1, 2)}` }],
      },
      narration:
        `Liczymy ważoną sumę dla neuronu h₁, używając JEGO WŁASNYCH wag (w=${fmt(W_H1_X1, 2)} dla x₁, ` +
        `w=${fmt(W_H1_X2, 2)} dla x₂) i biasu (${fmt(B_H1, 2)}): z_h1 = ${fmt(Z_H1, 2)}. To jeszcze nie jest ` +
        'wyjście neuronu — to surowy sygnał PRZED aktywacją. Ten krok, sam w sobie, jest identyczny z tym, co ' +
        'robi zwykły model liniowy (regresja liniowa) — cała "moc" sieci neuronowej pojawi się dopiero w ' +
        'następnym kroku, przy nieliniowej aktywacji.',
      caption: 'z_h1: suma ważona',
    },
    {
      state: {
        stage: 2, zH1: Z_H1, aH1: A_H1,
        formulas: [{ note: 'aktywacja h₁ (ReLU):', math: String.raw`a_{h1} = \text{ReLU}(${fmt(Z_H1, 2)}) = \max(0, ${fmt(Z_H1, 2)}) = ${fmt(A_H1, 2)}` }],
      },
      narration:
        `Stosujemy ReLU do z_h1=${fmt(Z_H1, 2)}. Ponieważ ${fmt(Z_H1, 2)} > 0, ReLU przepuszcza tę wartość bez ` +
        `zmian: a_h1 = ${fmt(A_H1, 2)}. Gdyby z_h1 wyszło ujemne, a_h1 byłoby dokładnie 0 — neuron zostałby ` +
        '"wyłączony" dla tego konkretnego wejścia (to jest właśnie "rzadkość" aktywacji ReLU wspomniana w ' +
        'poprzednim scenariuszu). Dopiero a_h1, a nie z_h1, jest tym, co h₁ przekaże dalej.',
      caption: 'a_h1: aktywacja ReLU',
    },
    {
      state: {
        stage: 3, zH1: Z_H1, aH1: A_H1, zH2: Z_H2,
        formulas: [{ note: 'ważona suma h₂ (INNE wagi niż h₁!):', math: String.raw`z_{h2} = ${fmt(W_H2_X1, 2)}\cdot ${fmt(X1, 1)} + ${fmt(W_H2_X2, 2)}\cdot ${fmt(X2, 1)} + (${fmt(B_H2, 2)}) = ${fmt(Z_H2, 2)}` }],
      },
      narration:
        `Drugi neuron ukryty h₂ dostaje te SAME wejścia x₁, x₂, ale ma swój WŁASNY, niezależny zestaw wag ` +
        `(w=${fmt(W_H2_X1, 2)}, w=${fmt(W_H2_X2, 2)}, b=${fmt(B_H2, 2)}) — inny od wag h₁. Dzięki temu z_h2 = ` +
        `${fmt(Z_H2, 2)} — zupełnie inna liczba niż z_h1, mimo identycznego wejścia. To jest istota tego, że ` +
        'warstwa ukryta ma WIĘCEJ niż jeden neuron: każdy neuron może nauczyć się wykrywać inną kombinację ' +
        'cech wejściowych.',
      caption: 'z_h2: suma ważona',
    },
    {
      state: {
        stage: 4, zH1: Z_H1, aH1: A_H1, zH2: Z_H2, aH2: A_H2,
        formulas: [{ note: 'aktywacja h₂ (ReLU):', math: String.raw`a_{h2} = \text{ReLU}(${fmt(Z_H2, 2)}) = ${fmt(A_H2, 2)}` }],
      },
      narration:
        `Tak samo jak dla h₁: z_h2=${fmt(Z_H2, 2)} jest dodatnie, więc ReLU przepuszcza je bez zmian: a_h2 = ` +
        `${fmt(A_H2, 2)}. Warstwa ukryta skończyła swoją pracę — z dwóch surowych cech x₁, x₂ zbudowała dwie ` +
        'nowe, wyuczone wartości a_h1 i a_h2, które za chwilę staną się WEJŚCIEM dla neuronu wyjściowego.',
      caption: 'a_h2: aktywacja ReLU',
    },
    {
      state: {
        stage: 5, zH1: Z_H1, aH1: A_H1, zH2: Z_H2, aH2: A_H2, zOut: Z_OUT,
        formulas: [{ note: 'ważona suma wyjścia (wejście = a_h1, a_h2!):', math: String.raw`z_{out} = ${fmt(W_OUT_H1, 2)}\cdot ${fmt(A_H1, 2)} + (${fmt(W_OUT_H2, 2)})\cdot ${fmt(A_H2, 2)} + ${fmt(B_OUT, 2)} = ${fmt(Z_OUT, 2)}` }],
      },
      narration:
        `Neuron wyjściowy liczy ważoną sumę, ale UWAGA na wejścia: to nie x₁, x₂, tylko a_h1=${fmt(A_H1, 2)} i ` +
        `a_h2=${fmt(A_H2, 2)} — wyjścia warstwy ukrytej. z_out = ${fmt(Z_OUT, 2)}. To dokładnie ten szczegół z ` +
        'poprzedniego scenariusza: warstwa wyjściowa "widzi" świat już przetworzony przez warstwę ukrytą, nie ' +
        'surowe dane.',
      caption: 'z_out: suma ważona',
    },
    {
      state: {
        stage: 6, zH1: Z_H1, aH1: A_H1, zH2: Z_H2, aH2: A_H2, zOut: Z_OUT, aOut: A_OUT,
        formulas: [{ note: 'aktywacja wyjścia (sigmoid):', math: String.raw`\hat y = \sigma(${fmt(Z_OUT, 2)}) = \frac{1}{1+e^{-${fmt(Z_OUT, 2)}}} = ${fmt(A_OUT, 4)}` }],
      },
      narration:
        `Sigmoid ściska z_out=${fmt(Z_OUT, 2)} do przedziału (0,1): ŷ = ${fmt(A_OUT, 4)}. To jest FINALNA ` +
        'predykcja sieci — interpretowana jako "sieć ocenia prawdopodobieństwo klasy pozytywnej na ' +
        `${fmt(A_OUT * 100, 1)}%". To niewiele powyżej 0.5, czyli sieć dopiero LEKKO skłania się ku klasie ` +
        'pozytywnej — zaraz zobaczymy, jak bardzo różni się to od prawdziwej etykiety.',
      caption: 'ŷ: predykcja końcowa',
    },
    {
      state: {
        stage: 7, zH1: Z_H1, aH1: A_H1, zH2: Z_H2, aH2: A_H2, zOut: Z_OUT, aOut: A_OUT,
        formulas: [],
      },
      narration:
        `Całe przejście w przód: x=(${fmt(X1, 1)}, ${fmt(X2, 1)}) → warstwa ukryta (a_h1=${fmt(A_H1, 2)}, ` +
        `a_h2=${fmt(A_H2, 2)}) → predykcja ŷ=${fmt(A_OUT, 4)}. Mamy predykcję, ale mamy też prawdziwą ` +
        `etykietę y=${TARGET}, ustaloną od samego początku. W następnym scenariuszu zmierzymy, JAK BARDZO ` +
        'predykcja się myli, za pomocą funkcji straty.',
      caption: 'Cały forward pass',
    },
  ];
}

function renderForward(state: ForwardState): React.ReactNode {
  const h1On = state.stage >= 1;
  const h2On = state.stage >= 3;
  const outOn = state.stage >= 5;
  const status = (on: boolean, computing: boolean): NeuronStatus => (!on ? 'idle' : computing ? 'computing' : 'done');

  const cfg: NetworkCfg = {
    x1: { status: 'done', value: X1 },
    x2: { status: 'done', value: X2 },
    h1: { status: status(h1On, state.stage === 1 || state.stage === 2), z: state.zH1, a: state.aH1, activationLabel: h1On ? 'ReLU' : undefined },
    h2: { status: status(h2On, state.stage === 3 || state.stage === 4), z: state.zH2, a: state.aH2, activationLabel: h2On ? 'ReLU' : undefined },
    out: { status: status(outOn, state.stage === 5 || state.stage === 6), z: state.zOut, a: state.aOut, activationLabel: outOn ? 'sigmoid' : undefined },
    eX1H1: { direction: 'forward', active: h1On, label: `w=${fmt(W_H1_X1, 2)}` },
    eX1H2: { direction: 'forward', active: h2On, label: `w=${fmt(W_H2_X1, 2)}` },
    eX2H1: { direction: 'forward', active: h1On, label: `w=${fmt(W_H1_X2, 2)}` },
    eX2H2: { direction: 'forward', active: h2On, label: `w=${fmt(W_H2_X2, 2)}` },
    eH1O: { direction: 'forward', active: outOn, label: `w=${fmt(W_OUT_H1, 2)}` },
    eH2O: { direction: 'forward', active: outOn, label: `w=${fmt(W_OUT_H2, 2)}` },
  };

  return (
    <>
      <text x={350} y={TITLE_Y} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Przejście w przód (forward pass) na konkretnych liczbach
      </text>
      {drawNetwork(cfg)}
      <FormulaPanel lines={state.formulas} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Funkcja straty
// ═════════════════════════════════════════════════════════════════════════

interface LossState {
  showTarget: boolean;
  showFormula: boolean;
  showValue: boolean;
  formulas: FormulaLine[];
}

function buildLossSteps(): Step<LossState>[] {
  return [
    {
      state: { showTarget: false, showFormula: false, showValue: false, formulas: [] },
      narration:
        `Przypomnienie z poprzedniego scenariusza: nasza sieć, dla wejścia x=(${fmt(X1, 1)}, ${fmt(X2, 1)}), ` +
        `wyprodukowała predykcję ŷ=${fmt(A_OUT, 4)}. Teraz musimy przełożyć "jak bardzo się myli" na JEDNĄ, ` +
        'konkretną liczbę, którą później będziemy minimalizować — do tego służy funkcja straty.',
      caption: 'Przypomnienie predykcji',
    },
    {
      state: { showTarget: true, showFormula: false, showValue: false, formulas: [] },
      narration:
        `Ujawniamy prawdziwą etykietę: y = ${TARGET} (klasa pozytywna). To jest wartość, którą sieć POWINNA ` +
        'była przewidzieć — w uczeniu nadzorowanym mamy ją z góry, z danych treningowych, i to właśnie ' +
        'różnica między y a ŷ napędza cały proces uczenia.',
      caption: 'Prawdziwa etykieta y=1',
    },
    {
      state: {
        showTarget: true, showFormula: true, showValue: false,
        formulas: [
          { note: 'binarna entropia krzyżowa (ogólnie):', math: String.raw`L(y,\hat y) = -\left[y\ln\hat y + (1-y)\ln(1-\hat y)\right]` },
        ],
      },
      narration:
        'Wybieramy binarną entropię krzyżową (binary cross-entropy) jako funkcję straty — to naturalny wybór ' +
        'DOKŁADNIE dlatego, że nasza aktywacja wyjścia to sigmoid (predykcja jako prawdopodobieństwo klasy ' +
        'pozytywnej): ta strata mocno "karze" pewne siebie, ale BŁĘDNE predykcje (np. ŷ bliskie 0, gdy y=1), a ' +
        'łagodnie karze niepewne predykcje bliskie 0.5. Dla regresji z liniową aktywacją wyjścia naturalnym ' +
        'wyborem byłby zamiast tego błąd średniokwadratowy — funkcja straty, tak jak aktywacja wyjścia, jest ' +
        'DOBIERANA DO ZADANIA, nie uniwersalna.',
      caption: 'Formuła: entropia krzyżowa',
    },
    {
      state: {
        showTarget: true, showFormula: true, showValue: true,
        formulas: [
          { note: 'dla y=1 upraszcza się do:', math: String.raw`L = -\ln(\hat y)` },
          { note: 'podstawiając ŷ:', math: String.raw`L = -\ln(${fmt(A_OUT, 4)}) = ${fmt(LOSS, 4)}` },
        ],
      },
      narration:
        `Ponieważ y=1, drugi składnik formuły znika (mnożnik 1-y=0), więc L = -ln(ŷ). Podstawiając ŷ=` +
        `${fmt(A_OUT, 4)}, dostajemy L = ${fmt(LOSS, 4)}. To NIE jest liczba bliska zeru — sieć wciąż jest ` +
        'wyraźnie niepewna/pomylona względem prawdziwej etykiety (idealna predykcja ŷ=1 dałaby L=0).',
      caption: 'L = 0.6588',
    },
    {
      state: {
        showTarget: true, showFormula: true, showValue: true,
        formulas: [{ note: 'wynik:', math: String.raw`L = ${fmt(LOSS, 4)}` }],
      },
      narration:
        'Mamy teraz jedną liczbę, L=0.6588, opisującą CAŁKOWITY błąd sieci na tym przykładzie. Ale ta liczba ' +
        'sama w sobie nie mówi nam, JAK poprawić którąkolwiek z siedmiu wag/biasów w sieci — nie mówi ani w ' +
        'którą stronę, ani jak mocno je zmienić. Żeby to wiedzieć, potrzebujemy gradientu straty względem ' +
        'KAŻDEJ wagi — a policzenie go dla wag głęboko "wewnątrz" sieci wymaga propagacji wstecznej i reguły ' +
        'łańcuchowej, co jest tematem następnego, centralnego scenariusza.',
      caption: 'Dalej: propagacja wsteczna',
    },
  ];
}

function renderLoss(state: LossState): React.ReactNode {
  const { out } = LAYOUT;
  const cfg: NetworkCfg = {
    x1: { status: 'done', value: X1 },
    x2: { status: 'done', value: X2 },
    h1: { status: 'done', z: Z_H1, a: A_H1, activationLabel: 'ReLU' },
    h2: { status: 'done', z: Z_H2, a: A_H2, activationLabel: 'ReLU' },
    out: { status: 'done', z: Z_OUT, a: A_OUT, activationLabel: 'sigmoid' },
    eX1H1: { direction: 'forward', active: false, label: `w=${fmt(W_H1_X1, 2)}` },
    eX1H2: { direction: 'forward', active: false, label: `w=${fmt(W_H2_X1, 2)}` },
    eX2H1: { direction: 'forward', active: false, label: `w=${fmt(W_H1_X2, 2)}` },
    eX2H2: { direction: 'forward', active: false, label: `w=${fmt(W_H2_X2, 2)}` },
    eH1O: { direction: 'forward', active: false, label: `w=${fmt(W_OUT_H1, 2)}` },
    eH2O: { direction: 'forward', active: false, label: `w=${fmt(W_OUT_H2, 2)}` },
  };

  return (
    <>
      <text x={350} y={TITLE_Y} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Funkcja straty: jak bardzo predykcja się myli
      </text>
      {drawNetwork(cfg)}
      {state.showTarget && (
        <StateBadge x={out.x + 78} y={out.y} label={`y = ${TARGET}`} variant="info" width={64} />
      )}
      {state.showValue && (
        <StateBadge x={out.x + 78} y={out.y + 40} label={`L=${fmt(LOSS, 3)}`} variant="warning" width={72} />
      )}
      <FormulaPanel lines={state.formulas} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 4 — Propagacja wsteczna i reguła łańcuchowa, krok po kroku
// ═════════════════════════════════════════════════════════════════════════
// Centralny scenariusz tego tematu. Każdy krok pokazuje JEDNO ogniwo reguły
// łańcuchowej, nazywając wprost, które ogniwo to jest i dlaczego jest
// potrzebne — łącznie z "crux" momentem sumowania wkładu po połączeniach
// wychodzących z neuronu ukrytego (dlatego "wsteczna" w nazwie).

type BackEdgeFocus = 'none' | 'h1-out' | 'h2-out' | 'both-out' | 'in-h1' | 'in-h2' | 'all';

interface BackpropState {
  dLdaout?: number;
  dLdzout?: number;
  dLdwouth1?: number; dLdwouth2?: number; dLdbout?: number;
  dLdah1?: number; dLdah2?: number;
  dLdzh1?: number; dLdzh2?: number;
  dLdwh1x1?: number; dLdwh1x2?: number; dLdbh1?: number;
  dLdwh2x1?: number; dLdwh2x2?: number; dLdbh2?: number;
  activeEdge: BackEdgeFocus;
  formulas: FormulaLine[];
}

function buildBackpropSteps(): Step<BackpropState>[] {
  return [
    {
      state: {
        activeEdge: 'none',
        formulas: [{ note: 'ogólna reguła łańcuchowa dla dowolnej wagi:', math: String.raw`\frac{\partial L}{\partial w} = \frac{\partial L}{\partial a}\cdot\frac{\partial a}{\partial z}\cdot\frac{\partial z}{\partial w}` }],
      },
      narration:
        `Mamy L=${fmt(LOSS, 4)}, ale żeby POPRAWIĆ wagi, potrzebujemy ∂L/∂w dla KAŻDEJ z siedmiu wag/biasów. ` +
        'Dla wag warstwy wyjściowej L zależy od nich dość bezpośrednio (przez z_out). Ale od wag warstwy ' +
        'ukrytej L zależy tylko POŚREDNIO, przez długi łańcuch: w_ukryta → z_ukryte → a_ukryte → z_out → ŷ → L. ' +
        'Nie da się "skoczyć" od razu do ∂L/∂w_ukryta — trzeba przejść przez KAŻDE ogniwo tego łańcucha, ' +
        'mnożąc pochodne (reguła łańcuchowa), zaczynając od KOŃCA sieci i schodząc warstwa po warstwie w ' +
        'stronę początku. Właśnie dlatego ten algorytm nazywa się propagacją WSTECZNĄ.',
      caption: 'Po co propagacja wsteczna',
    },
    {
      state: {
        dLdaout: DL_DAOUT, activeEdge: 'none',
        formulas: [{ note: 'strata dla y=1: L=-ln(ŷ), więc:', math: String.raw`\frac{\partial L}{\partial \hat y} = -\frac{1}{\hat y} = -\frac{1}{${fmt(A_OUT, 4)}} = ${fmt(DL_DAOUT, 4)}` }],
      },
      narration:
        `Pierwsze ogniwo łańcucha: jak zmiana predykcji ŷ wpływa na stratę L? Różniczkując L=-ln(ŷ) po ŷ, ` +
        `dostajemy ∂L/∂ŷ = -1/ŷ = ${fmt(DL_DAOUT, 4)}. Wartość ujemna oznacza: zwiększenie ŷ (zbliżenie się do ` +
        'prawdziwej etykiety y=1) ZMNIEJSZA stratę — dokładnie zgodnie z intuicją. To jednak pochodna względem ' +
        'AKTYWACJI wyjścia, nie względem samych wag — do wag jeszcze daleka droga.',
      caption: 'Krok (a): ∂L/∂ŷ',
    },
    {
      state: {
        dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, activeEdge: 'none',
        formulas: [
          { note: 'pochodna sigmoidy w tym punkcie:', math: String.raw`\frac{\partial \hat y}{\partial z_{out}} = \hat y(1-\hat y) = ${fmt(DAOUT_DZOUT, 4)}` },
          { note: 'reguła łańcuchowa (mnożymy oba ogniwa):', math: String.raw`\frac{\partial L}{\partial z_{out}} = \frac{\partial L}{\partial \hat y}\cdot\frac{\partial \hat y}{\partial z_{out}} = (${fmt(DL_DAOUT, 4)})\cdot ${fmt(DAOUT_DZOUT, 4)} = ${fmt(DL_DZOUT, 4)}` },
        ],
      },
      narration:
        'Wagi determinują z_out LINIOWO (z_out=Σw·a+b), a nie ŷ bezpośrednio — między z_out a ŷ stoi ' +
        'nieliniowa sigmoida. Żeby dowiedzieć się, jak L reaguje na zmiany z_out, musimy DOŁOŻYĆ do poprzedniego ' +
        'wyniku pochodną samej sigmoidy w tym punkcie: ∂ŷ/∂z_out = ŷ(1-ŷ). Mnożymy oba ogniwa (reguła ' +
        `łańcuchowa) i dostajemy δ_out = ∂L/∂z_out = ${fmt(DL_DZOUT, 4)}. To jest "lokalny błąd" neuronu ` +
        'wyjściowego — od niego zaraz odbijemy się w obie strony: do wag wyjściowych i wstecz do warstwy ukrytej.',
      caption: 'Krok (b): ∂L/∂z_out',
    },
    {
      state: {
        dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, activeEdge: 'h1-out',
        formulas: [{ note: 'lokalny błąd × to, co "weszło" przez tę wagę (a_h1):', math: String.raw`\frac{\partial L}{\partial w_{h1\to out}} = \frac{\partial L}{\partial z_{out}}\cdot a_{h1} = (${fmt(DL_DZOUT, 4)})\cdot ${fmt(A_H1, 2)} = ${fmt(DL_DWOUTH1, 4)}` }],
      },
      narration:
        `Pierwszy KONKRETNY gradient wagi: waga h1→out wpływa na z_out ze współczynnikiem a_h1 (bo ` +
        'z_out=w·a_h1+...), więc jej gradient to lokalny błąd δ_out razy a_h1: ∂L/∂w = ' +
        `${fmt(DL_DWOUTH1, 4)}. Ten wzór — "lokalny błąd razy to, co przez tę wagę faktycznie wpłynęło" — to ` +
        'uniwersalny przepis, który będziemy powtarzać dla każdej wagi w sieci, warstwa po warstwie.',
      caption: 'Krok (c): gradient wagi h₁→out',
    },
    {
      state: {
        dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT,
        activeEdge: 'both-out',
        formulas: [
          { note: 'analogicznie dla wagi h2→out:', math: String.raw`\frac{\partial L}{\partial w_{h2\to out}} = ${fmt(DL_DZOUT, 4)}\cdot ${fmt(A_H2, 2)} = ${fmt(DL_DWOUTH2, 4)}` },
          { note: 'bias wyjścia (jego "wejście" to zawsze 1):', math: String.raw`\frac{\partial L}{\partial b_{out}} = \frac{\partial L}{\partial z_{out}} = ${fmt(DL_DBOUT, 4)}` },
        ],
      },
      narration:
        `Tym samym przepisem liczymy gradient wagi h2→out: δ_out·a_h2 = ${fmt(DL_DWOUTH2, 4)}. Bias liczy się ` +
        'jeszcze prościej — bias zawsze "wchodzi" do sumy ważonej z mnożnikiem 1, więc jego gradient to po ' +
        `prostu δ_out = ${fmt(DL_DBOUT, 4)}. Cała warstwa wyjściowa ma już policzone gradienty — teraz musimy ` +
        'zejść niżej, do warstwy ukrytej.',
      caption: 'Krok (c): w₂ i bias wyjścia',
    },
    {
      state: {
        ...{ dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT },
        dLdah1: DL_DAH1, activeEdge: 'h1-out',
        formulas: [{
          note: 'SUMA po wszystkich połączeniach, którymi h₁ karmi następną warstwę:',
          math: String.raw`\frac{\partial L}{\partial a_{h1}} = \sum_k \frac{\partial L}{\partial z_{out,k}}\cdot w_{h1\to out,k} = ${fmt(DL_DZOUT, 4)}\cdot ${fmt(W_OUT_H1, 2)} = ${fmt(DL_DAH1, 4)}`,
        }],
      },
      narration:
        'To jest CRUX propagacji wstecznej. Neuron h₁ wpływa na L WYŁĄCZNIE poprzez to, jak jego wyjście a_h1 ' +
        'wchodzi do KAŻDEGO neuronu następnej warstwy, z którym jest połączony. W ogólnym przypadku trzeba by ' +
        'ZSUMOWAĆ wkład δ·w z KAŻDEGO takiego połączenia — błąd "spływa z powrotem" każdą ścieżką, którą h₁ ' +
        'nakarmił w przód. W naszej sieci h₁ prowadzi tylko JEDNO połączenie (do jedynego neuronu ' +
        'wyjściowego), więc suma ma tu tylko jeden składnik: ∂L/∂a_h1 = δ_out·w_(h1→out) = ' +
        `${fmt(DL_DAH1, 4)}. Gdyby warstwa wyjściowa miała więcej neuronów, do których h₁ też prowadziłby ` +
        'wagi, doszłyby kolejne składniki tej sumy. Właśnie to zbieranie błędu z powrotem przez wszystkie ' +
        'ścieżki w przód nadaje propagacji wstecznej jej nazwę.',
      caption: 'Krok (d): błąd wraca do h₁ — crux',
    },
    {
      state: {
        ...{ dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT },
        dLdah1: DL_DAH1, dLdah2: DL_DAH2, activeEdge: 'h2-out',
        formulas: [{ note: 'ten sam mechanizm dla h₂ (znów suma o 1 składniku):', math: String.raw`\frac{\partial L}{\partial a_{h2}} = ${fmt(DL_DZOUT, 4)}\cdot (${fmt(W_OUT_H2, 2)}) = ${fmt(DL_DAH2, 4)}` }],
      },
      narration:
        `Ten sam mechanizm dla h₂: ∂L/∂a_h2 = δ_out·w_(h2→out) = ${fmt(DL_DAH2, 4)}. Zwróć uwagę na ZNAK — ` +
        'wychodzi DODATNI, w przeciwieństwie do ujemnego wyniku dla h₁. To dlatego, że waga w_(h2→out) jest ' +
        'ujemna: zwiększanie a_h2 obecnie PODNOSI stratę (bo ta waga ciągnie predykcję w złą stronę), podczas ' +
        'gdy zwiększanie a_h1 ją obniża. Gradienty różnych neuronów mogą "ciągnąć" w przeciwne strony — sieć ' +
        'będzie musiała to uzgodnić przy aktualizacji wag.',
      caption: 'Krok (d): błąd wraca do h₂',
    },
    {
      state: {
        ...{ dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT, dLdah1: DL_DAH1, dLdah2: DL_DAH2 },
        dLdzh1: DL_DZH1, activeEdge: 'none',
        formulas: [
          { note: `pochodna ReLU w z_h1=${fmt(Z_H1, 2)} (>0 → neuron był "aktywny"):`, math: String.raw`\text{ReLU}'(z_{h1}) = 1` },
          { note: 'reguła łańcuchowa (drugi raz, teraz w warstwie ukrytej):', math: String.raw`\frac{\partial L}{\partial z_{h1}} = \frac{\partial L}{\partial a_{h1}}\cdot \text{ReLU}'(z_{h1}) = ${fmt(DL_DAH1, 4)}\cdot 1 = ${fmt(DL_DZH1, 4)}` },
        ],
      },
      narration:
        'Dokładnie ten sam schemat co w kroku (b), tylko teraz w warstwie ukrytej: żeby przejść od ∂L/∂a_h1 do ' +
        '∂L/∂z_h1, musimy pomnożyć przez pochodną AKTYWACJI h₁, czyli ReLU. Pochodna ReLU to "bramka": ' +
        'dokładnie 1, gdy neuron był aktywny (z>0) — gradient przechodzi bez zmian; dokładnie 0, gdy z≤0 — ' +
        'gradient zostaje CAŁKOWICIE zablokowany, niezależnie od tego, jak duży błąd nadszedł z góry (to ' +
        `zjawisko, w skrajnych przypadkach, nazywa się "umierającym ReLU"). Tu z_h1=${fmt(Z_H1, 2)}>0, więc ` +
        `pochodna=1 i δ_h1 = ${fmt(DL_DZH1, 4)} — liczbowo bez zmiany względem poprzedniego kroku.`,
      caption: 'Krok (e): ∂L/∂z_h1',
    },
    {
      state: {
        ...{ dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT, dLdah1: DL_DAH1, dLdah2: DL_DAH2 },
        dLdzh1: DL_DZH1, dLdzh2: DL_DZH2, activeEdge: 'none',
        formulas: [{ note: `analogicznie dla h₂ (z_h2=${fmt(Z_H2, 2)}>0 → ReLU'=1):`, math: String.raw`\frac{\partial L}{\partial z_{h2}} = ${fmt(DL_DAH2, 4)}\cdot 1 = ${fmt(DL_DZH2, 4)}` }],
      },
      narration:
        `Analogicznie dla h₂: z_h2=${fmt(Z_H2, 2)} też jest dodatnie, więc ReLU'=1 i δ_h2 = ∂L/∂a_h2 = ` +
        `${fmt(DL_DZH2, 4)}. Oba neurony ukryte mają teraz swój "lokalny błąd" δ policzony — zostaje ostatni ` +
        'krok: przełożyć go na gradienty ICH WŁASNYCH wag (tych łączących je z warstwą wejściową).',
      caption: 'Krok (e): ∂L/∂z_h2',
    },
    {
      state: {
        ...{ dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT, dLdah1: DL_DAH1, dLdah2: DL_DAH2, dLdzh1: DL_DZH1, dLdzh2: DL_DZH2 },
        dLdwh1x1: DL_DWH1X1, dLdwh1x2: DL_DWH1X2, dLdbh1: DL_DBH1, activeEdge: 'in-h1',
        formulas: [
          { note: 'ten sam przepis co dla wag wyjściowych — teraz "wejściem" jest x, nie a:', math: String.raw`\frac{\partial L}{\partial w_{x1\to h1}} = \frac{\partial L}{\partial z_{h1}}\cdot x_1 = ${fmt(DL_DZH1, 4)}\cdot ${fmt(X1, 1)} = ${fmt(DL_DWH1X1, 4)}` },
          { math: String.raw`\frac{\partial L}{\partial w_{x2\to h1}} = ${fmt(DL_DZH1, 4)}\cdot ${fmt(X2, 1)} = ${fmt(DL_DWH1X2, 4)},\quad \frac{\partial L}{\partial b_{h1}} = ${fmt(DL_DBH1, 4)}` },
        ],
      },
      narration:
        'Dotarliśmy do wag warstwy ukrytej — i to jest dokładnie ta sama reguła "lokalny błąd razy to, co ' +
        'weszło przez wagę", tylko że teraz tym "wejściem" jest surowa cecha x, a nie aktywacja innego ' +
        `neuronu (bo poprzednią warstwą h₁ jest warstwa WEJŚCIOWA). ∂L/∂w_(x1→h1) = δ_h1·x1 = ` +
        `${fmt(DL_DWH1X1, 4)}, ∂L/∂w_(x2→h1) = δ_h1·x2 = ${fmt(DL_DWH1X2, 4)}, ∂L/∂b_h1 = δ_h1 = ` +
        `${fmt(DL_DBH1, 4)}. Te trzy liczby były NIEOSIĄGALNE bez najpierw policzenia δ_h1 — a δ_h1 był ` +
        'nieosiągalny bez najpierw zebrania błędu z warstwy wyjściowej. Stąd konieczność iść WSTECZ, warstwa ' +
        'po warstwie.',
      caption: 'Krok (f): gradienty wag do h₁',
    },
    {
      state: {
        ...{ dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT, dLdah1: DL_DAH1, dLdah2: DL_DAH2, dLdzh1: DL_DZH1, dLdzh2: DL_DZH2, dLdwh1x1: DL_DWH1X1, dLdwh1x2: DL_DWH1X2, dLdbh1: DL_DBH1 },
        dLdwh2x1: DL_DWH2X1, dLdwh2x2: DL_DWH2X2, dLdbh2: DL_DBH2, activeEdge: 'in-h2',
        formulas: [
          { note: 'analogicznie dla wag prowadzących do h₂:', math: String.raw`\frac{\partial L}{\partial w_{x1\to h2}} = ${fmt(DL_DZH2, 4)}\cdot ${fmt(X1, 1)} = ${fmt(DL_DWH2X1, 4)}` },
          { math: String.raw`\frac{\partial L}{\partial w_{x2\to h2}} = ${fmt(DL_DZH2, 4)}\cdot ${fmt(X2, 1)} = ${fmt(DL_DWH2X2, 4)},\quad \frac{\partial L}{\partial b_{h2}} = ${fmt(DL_DBH2, 4)}` },
        ],
      },
      narration:
        `Dokładnie ten sam przepis dla wag prowadzących do h₂: ∂L/∂w_(x1→h2)=${fmt(DL_DWH2X1, 4)}, ` +
        `∂L/∂w_(x2→h2)=${fmt(DL_DWH2X2, 4)}, ∂L/∂b_h2=${fmt(DL_DBH2, 4)}. Mamy teraz gradient dla WSZYSTKICH ` +
        'siedmiu parametrów sieci — sześciu wag i biasu w każdej z dwóch warstw z wagami (warstwa ukryta i ' +
        'wyjściowa).',
      caption: 'Krok (f): gradienty wag do h₂',
    },
    {
      state: {
        dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT,
        dLdah1: DL_DAH1, dLdah2: DL_DAH2, dLdzh1: DL_DZH1, dLdzh2: DL_DZH2,
        dLdwh1x1: DL_DWH1X1, dLdwh1x2: DL_DWH1X2, dLdbh1: DL_DBH1,
        dLdwh2x1: DL_DWH2X1, dLdwh2x2: DL_DWH2X2, dLdbh2: DL_DBH2,
        activeEdge: 'all', formulas: [],
      },
      narration:
        'Pełna mapa gradientów naraz (wszystkie krawędzie, przerywane i czerwone, niosą teraz swoją wartość ' +
        '∂L/∂w). Zwróć uwagę, że przez CAŁĄ sieć powtórzyliśmy dokładnie DWA wzorce: (1) reguła łańcuchowa, ' +
        'żeby przejść od błędu "za aktywacją" do błędu "za sumą ważoną" danego neuronu (mnożąc przez pochodną ' +
        'jego aktywacji), i (2) "lokalny błąd razy wejście", żeby z tego lokalnego błędu neuronu wyliczyć ' +
        'gradient KAŻDEJ wagi wchodzącej do niego. To właśnie ten sam, powtarzalny przepis na każdej warstwie ' +
        'sprawia, że propagacja wsteczna jest efektywna obliczeniowo (koszt liniowy względem liczby wag), a ' +
        'nie eksplodująco droga.',
      caption: 'Cała mapa gradientów',
    },
    {
      state: {
        dLdaout: DL_DAOUT, dLdzout: DL_DZOUT, dLdwouth1: DL_DWOUTH1, dLdwouth2: DL_DWOUTH2, dLdbout: DL_DBOUT,
        dLdah1: DL_DAH1, dLdah2: DL_DAH2, dLdzh1: DL_DZH1, dLdzh2: DL_DZH2,
        dLdwh1x1: DL_DWH1X1, dLdwh1x2: DL_DWH1X2, dLdbh1: DL_DBH1,
        dLdwh2x1: DL_DWH2X1, dLdwh2x2: DL_DWH2X2, dLdbh2: DL_DBH2,
        activeEdge: 'all', formulas: [],
      },
      narration:
        'Mamy teraz i kierunek, i wielkość wpływu każdej wagi na stratę. Ostatni krok całego procesu uczenia: ' +
        'wykorzystać te gradienty, żeby FAKTYCZNIE zmienić wagi tak, by strata się zmniejszyła — to jest ' +
        'spadek gradientu, temat ostatniego scenariusza.',
      caption: 'Dalej: spadek gradientu',
    },
  ];
}

function backEdgeShow(gradVal: number | undefined, forced: boolean): { show: boolean; active: boolean; label?: string } {
  if (gradVal !== undefined) return { show: true, active: true, label: `∂L/∂w=${fmt(gradVal, 4)}` };
  if (forced) return { show: true, active: true };
  return { show: false, active: false };
}

function nodeDeltaTag(aVal: number | undefined, zVal: number | undefined): string | undefined {
  if (zVal !== undefined) return `δ=${fmt(zVal, 4)}`;
  if (aVal !== undefined) return `∂L/∂a=${fmt(aVal, 4)}`;
  return undefined;
}

function renderBackprop(state: BackpropState): React.ReactNode {
  const { h1, h2, out } = LAYOUT;
  const cfg: NetworkCfg = {
    x1: { status: 'done', value: X1 },
    x2: { status: 'done', value: X2 },
    h1: { status: 'done', z: Z_H1, a: A_H1, activationLabel: 'ReLU' },
    h2: { status: 'done', z: Z_H2, a: A_H2, activationLabel: 'ReLU' },
    out: { status: 'done', z: Z_OUT, a: A_OUT, activationLabel: 'sigmoid' },
    eX1H1: { direction: 'forward', active: false, label: `w=${fmt(W_H1_X1, 2)}` },
    eX1H2: { direction: 'forward', active: false, label: `w=${fmt(W_H2_X1, 2)}` },
    eX2H1: { direction: 'forward', active: false, label: `w=${fmt(W_H1_X2, 2)}` },
    eX2H2: { direction: 'forward', active: false, label: `w=${fmt(W_H2_X2, 2)}` },
    eH1O: { direction: 'forward', active: false, label: `w=${fmt(W_OUT_H1, 2)}` },
    eH2O: { direction: 'forward', active: false, label: `w=${fmt(W_OUT_H2, 2)}` },
  };

  const h1OutForce = state.activeEdge === 'h1-out' || state.activeEdge === 'both-out' || state.activeEdge === 'all';
  const h2OutForce = state.activeEdge === 'h2-out' || state.activeEdge === 'both-out' || state.activeEdge === 'all';
  const inH1Force = state.activeEdge === 'in-h1' || state.activeEdge === 'all';
  const inH2Force = state.activeEdge === 'in-h2' || state.activeEdge === 'all';

  const h1OutEdge = backEdgeShow(state.dLdwouth1, h1OutForce);
  const h2OutEdge = backEdgeShow(state.dLdwouth2, h2OutForce);
  const x1H1Edge = backEdgeShow(state.dLdwh1x1, inH1Force);
  const x2H1Edge = backEdgeShow(state.dLdwh1x2, inH1Force);
  const x1H2Edge = backEdgeShow(state.dLdwh2x1, inH2Force);
  const x2H2Edge = backEdgeShow(state.dLdwh2x2, inH2Force);

  const outTag = nodeDeltaTag(state.dLdaout, state.dLdzout);
  const h1Tag = nodeDeltaTag(state.dLdah1, state.dLdzh1);
  const h2Tag = nodeDeltaTag(state.dLdah2, state.dLdzh2);

  return (
    <>
      <text x={350} y={TITLE_Y} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Propagacja wsteczna: reguła łańcuchowa krok po kroku
      </text>
      {drawNetwork(cfg)}

      {h1OutEdge.show && (
        <WeightEdge x1={h1.x + 26} y1={h1.y} x2={out.x - 26} y2={out.y}
          direction="backward" active={h1OutEdge.active} label={h1OutEdge.label} labelT={0.4} labelOffset={16} />
      )}
      {h2OutEdge.show && (
        <WeightEdge x1={h2.x + 26} y1={h2.y} x2={out.x - 26} y2={out.y}
          direction="backward" active={h2OutEdge.active} label={h2OutEdge.label} labelT={0.4} labelOffset={-16} />
      )}
      {x1H1Edge.show && (
        <WeightEdge x1={LAYOUT.x1.x + 24} y1={LAYOUT.x1.y} x2={h1.x - 26} y2={h1.y}
          direction="backward" active={x1H1Edge.active} label={x1H1Edge.label} labelT={0.72} labelOffset={11} />
      )}
      {x2H1Edge.show && (
        <WeightEdge x1={LAYOUT.x2.x + 24} y1={LAYOUT.x2.y} x2={h1.x - 26} y2={h1.y}
          direction="backward" active={x2H1Edge.active} label={x2H1Edge.label} labelT={0.72} labelOffset={-11} />
      )}
      {x1H2Edge.show && (
        <WeightEdge x1={LAYOUT.x1.x + 24} y1={LAYOUT.x1.y} x2={h2.x - 26} y2={h2.y}
          direction="backward" active={x1H2Edge.active} label={x1H2Edge.label} labelT={0.78} labelOffset={13} />
      )}
      {x2H2Edge.show && (
        <WeightEdge x1={LAYOUT.x2.x + 24} y1={LAYOUT.x2.y} x2={h2.x - 26} y2={h2.y}
          direction="backward" active={x2H2Edge.active} label={x2H2Edge.label} labelT={0.78} labelOffset={-13} />
      )}

      {outTag && <text x={out.x} y={out.y - 40} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#b91c1c">{outTag}</text>}
      {h1Tag && <text x={h1.x} y={h1.y - 40} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#b91c1c">{h1Tag}</text>}
      {h2Tag && <text x={h2.x} y={h2.y + 62} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#b91c1c">{h2Tag}</text>}

      <Legend
        x={460} y={52}
        items={[
          { color: '#334155', label: 'waga — przejście w przód', shape: 'line' },
          { color: '#dc2626', label: 'gradient — propagacja wsteczna', shape: 'line' },
        ]}
      />

      <FormulaPanel lines={state.formulas} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 5 — Aktualizacja wag (spadek gradientu)
// ═════════════════════════════════════════════════════════════════════════

interface UpdateState {
  updatedOut1: boolean;
  updatedOut2: boolean;
  updatedH1: boolean;
  updatedH2: boolean;
  verified: boolean;
  formulas: FormulaLine[];
}

function buildUpdateSteps(): Step<UpdateState>[] {
  return [
    {
      state: {
        updatedOut1: false, updatedOut2: false, updatedH1: false, updatedH2: false, verified: false,
        formulas: [{ note: `reguła aktualizacji (η=${fmt(ETA, 2)} — współczynnik uczenia):`, math: String.raw`w \leftarrow w - \eta\cdot\frac{\partial L}{\partial w}` }],
      },
      narration:
        `Mamy komplet gradientów z poprzedniego scenariusza. Reguła spadku gradientu mówi: nową wagę ` +
        'dostajemy odejmując od starej małą część (kontrolowaną przez współczynnik uczenia η) jej gradientu. ' +
        'ODEJMUJEMY, bo gradient wskazuje kierunek NAJSZYBSZEGO WZROSTU straty — idąc w stronę PRZECIWNĄ do ' +
        `gradientu, poruszamy się w stronę, w której strata MALEJE. Ustalamy η=${fmt(ETA, 2)}: zbyt duże η ` +
        'grozi "przeskoczeniem" minimum i niestabilnością uczenia, zbyt małe — bardzo powolnym uczeniem.',
      caption: 'Reguła: w ← w − η·∂L/∂w',
    },
    {
      state: {
        updatedOut1: true, updatedOut2: false, updatedH1: false, updatedH2: false, verified: false,
        formulas: [{ note: 'waga h₁→out:', math: String.raw`w_{h1\to out} \leftarrow ${fmt(W_OUT_H1, 2)} - ${fmt(ETA, 2)}\cdot(${fmt(DL_DWOUTH1, 4)}) = ${fmt(W_OUT_H1_NEW, 4)}` }],
      },
      narration:
        `Aktualizujemy pierwszą wagę warstwy wyjściowej. Gradient był ujemny (${fmt(DL_DWOUTH1, 4)}), więc ` +
        `odejmowanie η razy gradient DODAJE do wagi: w_(h1→out) rośnie z ${fmt(W_OUT_H1, 2)} do ` +
        `${fmt(W_OUT_H1_NEW, 4)}. Sens: zwiększenie tej wagi zmniejszyłoby stratę, więc gradient descent ją ` +
        'zwiększa — dokładnie zgodnie z tym, co obiecywał gradient.',
      caption: 'Aktualizacja w_(h1→out)',
    },
    {
      state: {
        updatedOut1: true, updatedOut2: true, updatedH1: false, updatedH2: false, verified: false,
        formulas: [
          { note: 'waga h₂→out:', math: String.raw`w_{h2\to out} \leftarrow (${fmt(W_OUT_H2, 2)}) - ${fmt(ETA, 2)}\cdot(${fmt(DL_DWOUTH2, 4)}) = ${fmt(W_OUT_H2_NEW, 4)}` },
          { note: 'bias wyjścia:', math: String.raw`b_{out} \leftarrow ${fmt(B_OUT, 2)} - ${fmt(ETA, 2)}\cdot(${fmt(DL_DBOUT, 4)}) = ${fmt(B_OUT_NEW, 4)}` },
        ],
      },
      narration:
        `Tak samo aktualizujemy drugą wagę wyjściową i bias: w_(h2→out) idzie z ${fmt(W_OUT_H2, 2)} do ` +
        `${fmt(W_OUT_H2_NEW, 4)}, b_out z ${fmt(B_OUT, 2)} do ${fmt(B_OUT_NEW, 4)}. Cała warstwa wyjściowa jest ` +
        'już zaktualizowana — pozostaje warstwa ukryta.',
      caption: 'Aktualizacja w_(h2→out) i biasu',
    },
    {
      state: {
        updatedOut1: true, updatedOut2: true, updatedH1: true, updatedH2: false, verified: false,
        formulas: [
          { note: 'wagi wchodzące do h₁:', math: String.raw`w_{x1\to h1} \leftarrow ${fmt(W_H1_X1, 2)} - ${fmt(ETA, 2)}\cdot(${fmt(DL_DWH1X1, 4)}) = ${fmt(W_H1_X1_NEW, 4)}` },
          { math: String.raw`w_{x2\to h1} \leftarrow (${fmt(W_H1_X2, 2)}) - ${fmt(ETA, 2)}\cdot(${fmt(DL_DWH1X2, 4)}) = ${fmt(W_H1_X2_NEW, 4)},\quad b_{h1}\leftarrow ${fmt(B_H1_NEW, 4)}` },
        ],
      },
      narration:
        'Ten sam wzór działa identycznie dla wag ukrytych — to jest właśnie powód, dla którego backprop + ' +
        `spadek gradientu skalują się na sieci o dowolnej głębokości. w_(x1→h1) idzie z ${fmt(W_H1_X1, 2)} do ` +
        `${fmt(W_H1_X1_NEW, 4)}, w_(x2→h1) z ${fmt(W_H1_X2, 2)} do ${fmt(W_H1_X2_NEW, 4)}, bias h₁ do ` +
        `${fmt(B_H1_NEW, 4)}. To jest przynajmniej JEDNA waga warstwy UKRYTEJ faktycznie zaktualizowana na ` +
        'podstawie gradientu, który przeszedł całą drogę przez propagację wsteczną.',
      caption: 'Aktualizacja wag do h₁',
    },
    {
      state: {
        updatedOut1: true, updatedOut2: true, updatedH1: true, updatedH2: true, verified: false,
        formulas: [
          { note: 'wagi wchodzące do h₂:', math: String.raw`w_{x1\to h2} \leftarrow ${fmt(W_H2_X1, 2)} - ${fmt(ETA, 2)}\cdot(${fmt(DL_DWH2X1, 4)}) = ${fmt(W_H2_X1_NEW, 4)}` },
          { math: String.raw`w_{x2\to h2} \leftarrow ${fmt(W_H2_X2, 2)} - ${fmt(ETA, 2)}\cdot(${fmt(DL_DWH2X2, 4)}) = ${fmt(W_H2_X2_NEW, 4)},\quad b_{h2}\leftarrow ${fmt(B_H2_NEW, 4)}` },
        ],
      },
      narration:
        `Ostatnia grupa: wagi wchodzące do h₂ aktualizują się do ${fmt(W_H2_X1_NEW, 4)} i ` +
        `${fmt(W_H2_X2_NEW, 4)}, bias h₂ do ${fmt(B_H2_NEW, 4)}. Wszystkie siedem parametrów sieci jest teraz ` +
        'zaktualizowanych na podstawie JEDNEGO przejścia: forward pass → strata → propagacja wsteczna → ' +
        'spadek gradientu. To jest dokładnie to, co nazywa się "jednym krokiem uczenia".',
      caption: 'Aktualizacja wag do h₂',
    },
    {
      state: {
        updatedOut1: true, updatedOut2: true, updatedH1: true, updatedH2: true, verified: true,
        formulas: [
          { note: 'nowe przejście w przód z zaktualizowanymi wagami:', math: String.raw`\hat y_{nowe} = ${fmt(A_OUT_V, 4)}\quad(\text{poprzednio } ${fmt(A_OUT, 4)})` },
          { note: 'strata po aktualizacji:', math: String.raw`L_{nowe} = ${fmt(LOSS_V, 4)}\quad(\text{poprzednio } ${fmt(LOSS, 4)})` },
        ],
      },
      narration:
        `Weryfikacja: puszczamy TE SAME dane wejściowe x=(${fmt(X1, 1)}, ${fmt(X2, 1)}) jeszcze raz przez sieć, ` +
        `ale z NOWYMI wagami. Predykcja przesunęła się z ${fmt(A_OUT, 4)} do ${fmt(A_OUT_V, 4)} — bliżej ` +
        `prawdziwej etykiety y=${TARGET}. Strata spadła z ${fmt(LOSS, 4)} do ${fmt(LOSS_V, 4)} — dokładnie ` +
        'tego oczekiwaliśmy po jednym kroku spadku gradientu w kierunku przeciwnym do gradientu. W praktyce ' +
        'ten cały cykl (forward → strata → backward → aktualizacja) powtarza się tysiące razy na tysiącach ' +
        'przykładów — to właśnie nazywamy "trenowaniem sieci".',
      caption: 'Weryfikacja: strata spadła',
    },
    {
      state: {
        updatedOut1: true, updatedOut2: true, updatedH1: true, updatedH2: true, verified: true,
        formulas: [],
      },
      narration:
        'Podsumowanie całego tematu na jednym przykładzie: warstwa wejściowa tylko PRZECHOWUJE dane (bez wag ' +
        'i aktywacji); warstwa ukryta liczy sumę ważoną i NIELINIOWĄ aktywację, żeby zbudować użyteczne cechy ' +
        'wewnętrzne; warstwa wyjściowa liczy formalnie to samo, ale jej aktywacja jest dobrana pod KSZTAŁT ' +
        'zadania (tu: sigmoid dla klasyfikacji binarnej). Strata mierzy błąd jedną liczbą. Propagacja wsteczna ' +
        'używa reguły łańcuchowej, żeby przenieść ten błąd z powrotem przez sieć, warstwa po warstwie, sumując ' +
        'wkład po wszystkich połączeniach wychodzących z każdego neuronu. Spadek gradientu używa tych ' +
        'gradientów, żeby faktycznie poprawić każdą wagę. To domyka pętlę uczenia sieci neuronowej.',
      caption: 'Podsumowanie',
    },
  ];
}

function renderUpdate(state: UpdateState): React.ReactNode {
  const wLabel = (oldVal: number, updated: boolean, newVal: number) =>
    updated ? `${fmt(oldVal, 2)}→${fmt(newVal, 3)}` : fmt(oldVal, 2);

  const cfg: NetworkCfg = {
    x1: { status: 'done', value: X1 },
    x2: { status: 'done', value: X2 },
    h1: {
      status: 'done',
      z: state.verified ? Z_H1_V : Z_H1,
      a: state.verified ? A_H1_V : A_H1,
      activationLabel: 'ReLU',
    },
    h2: {
      status: 'done',
      z: state.verified ? Z_H2_V : Z_H2,
      a: state.verified ? A_H2_V : A_H2,
      activationLabel: 'ReLU',
    },
    out: {
      status: 'done',
      z: state.verified ? Z_OUT_V : Z_OUT,
      a: state.verified ? A_OUT_V : A_OUT,
      activationLabel: 'sigmoid',
    },
    eX1H1: { direction: 'forward', active: state.updatedH1, label: wLabel(W_H1_X1, state.updatedH1, W_H1_X1_NEW) },
    eX1H2: { direction: 'forward', active: state.updatedH2, label: wLabel(W_H2_X1, state.updatedH2, W_H2_X1_NEW) },
    eX2H1: { direction: 'forward', active: state.updatedH1, label: wLabel(W_H1_X2, state.updatedH1, W_H1_X2_NEW) },
    eX2H2: { direction: 'forward', active: state.updatedH2, label: wLabel(W_H2_X2, state.updatedH2, W_H2_X2_NEW) },
    eH1O: { direction: 'forward', active: state.updatedOut1, label: wLabel(W_OUT_H1, state.updatedOut1, W_OUT_H1_NEW) },
    eH2O: { direction: 'forward', active: state.updatedOut2, label: wLabel(W_OUT_H2, state.updatedOut2, W_OUT_H2_NEW) },
  };

  return (
    <>
      <text x={350} y={TITLE_Y} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Aktualizacja wag: spadek gradientu w akcji
      </text>
      {drawNetwork(cfg)}
      {state.verified && (
        <text x={LAYOUT.out.x} y={LAYOUT.out.y - 40} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#047857">
          po aktualizacji
        </text>
      )}
      <FormulaPanel lines={state.formulas} />
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Wstęp: dlaczego warstwy MLP nie są "takie same"</h3>
    <p>
      Wielowarstwowy perceptron (MLP, multilayer perceptron) to sieć złożona z warstwy wejściowej, jednej lub
      więcej warstw ukrytych i warstwy wyjściowej. Częsta, myląca intuicja: skoro na diagramie wszystkie
      warstwy wyglądają jak "kółka połączone liniami", to wszystkie robią to samo. W praktyce role tych trzech
      typów warstw są funkcjonalnie różne, a rozróżnienie to jest kluczowe do zrozumienia całego pipeline'u:
      propagacji w przód, funkcji straty, propagacji wstecznej i spadku gradientu.
    </p>

    <h3>1. Model sztucznego neuronu — suma ważona, bias, aktywacja</h3>
    <p>
      Pojedynczy sztuczny neuron liczy dwa kroki: najpierw ważoną sumę swoich wejść plus bias,
    </p>
    <Tex math="z = \sum_i w_i x_i + b" block />
    <p>
      a potem stosuje funkcję aktywacji <Tex math="a = f(z)" />, która decyduje, co neuron "przekaże dalej".
      To właśnie WYBÓR funkcji aktywacji różni się między warstwą ukrytą a wyjściową — i to jest jądro tego
      tematu.
    </p>

    <h3>2. Architektura MLP: trzy różne role</h3>
    <ul>
      <li>
        <strong>Warstwa wejściowa</strong> — NIE liczy niczego. Nie ma wag, biasu ani aktywacji. Węzły
        wejściowe to tylko "gniazda" trzymające surowe wartości cech. Nazywanie ich "neuronami wejściowymi"
        bywa mylące, bo sugeruje obliczenia, których tam nie ma.
      </li>
      <li>
        <strong>Warstwa ukryta</strong> — liczy <Tex math="z=\sum w x + b" /> z poprzedniej warstwy, a potem
        stosuje NIELINIOWĄ aktywację <Tex math="a=f(z)" />. Zadanie tej warstwy to zbudować wewnętrzną,
        wyuczoną reprezentację cech. Bez nieliniowości złożenie wielu warstw matematycznie kolapsuje do
        jednej transformacji liniowej — głębokość sieci nie dawałaby żadnej dodatkowej mocy.
      </li>
      <li>
        <strong>Warstwa wyjściowa</strong> — formalnie liczy to samo (<Tex math="z=\sum w a + b" /> z warstwy
        ukrytej, potem aktywacja), ale aktywacja jest dobierana pod KSZTAŁT zadania, nie pod budowanie cech:
        sigmoid dla klasyfikacji binarnej (wyjście jako prawdopodobieństwo), softmax dla klasyfikacji
        wieloklasowej (rozkład prawdopodobieństwa sumujący się do 1), aktywacja liniowa/identycznościowa dla
        regresji (brak sztucznego ograniczenia zakresu wyniku).
      </li>
    </ul>
    <p>
      <strong>To jest błędne przekonanie, które ten temat koryguje:</strong> aktywacja warstwy ukrytej i
      aktywacja warstwy wyjściowej mogą nawet być tym samym wzorem (obie bywają sigmoidem), ale pełnią
      funkcjonalnie inną rolę — budowanie cech (hidden) kontra kształtowanie finalnej predykcji pod zadanie
      (output). Traktowanie ich jako "tej samej rzeczy w innym miejscu" prowadzi do niezrozumienia, dlaczego
      w ogóle wybiera się różne funkcje aktywacji w różnych warstwach.
    </p>

    <h3>3. Propagacja w przód (forward propagation)</h3>
    <p>
      Dane płyną przez sieć warstwa po warstwie: wejście → (suma ważona + aktywacja) w każdej warstwie
      ukrytej → (suma ważona + aktywacja) w warstwie wyjściowej → predykcja. Kluczowy szczegół: warstwa
      wyjściowa (i każda kolejna warstwa ukryta) bierze jako wejście AKTYWACJE poprzedniej warstwy, nie
      surowe dane wejściowe.
    </p>

    <h3>4. Funkcja straty</h3>
    <p>
      Funkcja straty przekłada różnicę między predykcją a prawdziwą etykietą na jedną liczbę do
      zminimalizowania. Wybór funkcji straty, tak jak wybór aktywacji wyjścia, zależy od zadania — binarna
      entropia krzyżowa dla klasyfikacji binarnej z sigmoidem na wyjściu:
    </p>
    <Tex math="L(y,\hat y) = -\left[y\ln\hat y + (1-y)\ln(1-\hat y)\right]" block />
    <p>
      albo błąd średniokwadratowy dla regresji z liniowym wyjściem:
    </p>
    <Tex math="L(y,\hat y) = \tfrac{1}{2}(y-\hat y)^2" block />

    <h3>5. Propagacja wsteczna i reguła łańcuchowa</h3>
    <p>
      Żeby zaktualizować wagę, potrzebujemy <Tex math="\partial L/\partial w" /> — jak zmiana tej wagi
      wpłynęłaby na stratę. Dla wag bliskich wyjściu ta zależność jest bezpośrednia, ale dla wag warstw
      wcześniejszych L zależy od nich tylko POŚREDNIO, przez łańcuch przekształceń. Reguła łańcuchowa mówi, że
      pochodną złożenia funkcji liczy się jako iloczyn pochodnych poszczególnych ogniw:
    </p>
    <Tex math="\frac{\partial L}{\partial w} = \frac{\partial L}{\partial a}\cdot\frac{\partial a}{\partial z}\cdot\frac{\partial z}{\partial w}" block />
    <p>
      Backpropagation stosuje tę regułę systematycznie, zaczynając od warstwy wyjściowej i idąc WSTECZ:
    </p>
    <ol>
      <li>
        Lokalny błąd wyjścia: <Tex math="\delta_{out} = \frac{\partial L}{\partial \hat y}\cdot\frac{\partial \hat y}{\partial z_{out}}" />.
      </li>
      <li>
        Gradient wagi wyjściowej: <Tex math="\frac{\partial L}{\partial w} = \delta_{out}\cdot a_{ukryte}" /> —
        lokalny błąd razy to, co przez tę wagę faktycznie wpłynęło.
      </li>
      <li>
        <strong>Propagacja błędu wstecz do warstwy ukrytej</strong> — to jest krok, od którego pochodzi nazwa
        algorytmu: błąd neuronu ukrytego to SUMA wkładów przez wszystkie połączenia, którymi ten neuron
        "karmił" następną warstwę:
        <Tex math="\frac{\partial L}{\partial a_{h}} = \sum_k \delta_{out,k}\cdot w_{h\to out,k}" block />
      </li>
      <li>
        Reguła łańcuchowa znowu, tym razem z pochodną aktywacji warstwy ukrytej:{' '}
        <Tex math="\delta_h = \frac{\partial L}{\partial a_h}\cdot\frac{\partial a_h}{\partial z_h}" />.
      </li>
      <li>
        Gradient wagi ukrytej: <Tex math="\frac{\partial L}{\partial w} = \delta_h\cdot x" /> — ten sam
        przepis co dla wag wyjściowych, tylko "wejściem" jest teraz surowa cecha x zamiast aktywacji.
      </li>
    </ol>
    <p>
      Nie da się policzyć gradientu wagi warstwy ukrytej BEZ najpierw poznania, jak jej neuron wpłynął na
      stratę przez WSZYSTKIE ścieżki w warstwie wyjściowej — stąd konieczność iść od końca sieci w stronę
      początku, warstwa po warstwie.
    </p>

    <h3>6. Spadek gradientu (gradient descent)</h3>
    <Tex math="w \leftarrow w - \eta\cdot\frac{\partial L}{\partial w}" block />
    <p>
      Odejmujemy (nie dodajemy!) gradient pomnożony przez współczynnik uczenia <Tex math="\eta" />, bo
      gradient wskazuje kierunek najszybszego WZROSTU straty — ruch w przeciwną stronę zmniejsza stratę.
      Zbyt duże <Tex math="\eta" /> grozi niestabilnością (przeskakiwaniem minimum), zbyt małe — bardzo
      powolnym uczeniem. Jeden pełny cykl: przejście w przód → strata → propagacja wsteczna → aktualizacja
      wag, to jeden "krok uczenia"; wielokrotne powtórzenie tego na danych treningowych to trening sieci.
    </p>

    <h3>Złożoność</h3>
    <ul>
      <li>
        Przejście w przód przez warstwę o <Tex math="n" /> wejściach i <Tex math="m" /> neuronach:{' '}
        <Tex math="O(n\cdot m)" /> operacji (mnożenie macierzy wag przez wektor wejść).
      </li>
      <li>
        Propagacja wsteczna ma tę samą złożoność co przejście w przód —{' '}
        <Tex math="O(n\cdot m)" /> na warstwę — dzięki temu, że każdy gradient wagi to jedno mnożenie już
        policzonych wielkości (lokalny błąd razy wejście), a nie osobne, kosztowne różniczkowanie od zera.
      </li>
    </ul>

    <h3>Gwarancje / ograniczenia</h3>
    <p>
      Backpropagation liczy dokładny gradient funkcji straty względem wag (nie przybliżenie) — ale sam
      gradient prowadzi tylko do LOKALNEGO kierunku poprawy, nie gwarantuje znalezienia globalnego minimum
      straty (powierzchnia straty w sieciach neuronowych nie jest wypukła). Głębokie sieci z aktywacjami
      typu sigmoid/tanh w warstwach ukrytych są podatne na zanikające gradienty (pochodna tych funkcji jest
      bliska zeru dla dużych |z|, więc mnożenie wielu takich małych pochodnych przez kolejne warstwy w
      regule łańcuchowej sprawia, że gradient docierający do wczesnych warstw staje się znikomo mały) — to
      jedna z praktycznych motywacji do używania ReLU w warstwach ukrytych głębszych sieci.
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '09',
    slug: '09-mlp-backprop',
    title: 'MLP: warstwy wejścia/ukrytej/wyjścia, propagacja wsteczna i reguła łańcuchowa',
    category: 'sieci-neuronowe-uwaga',
    summary:
      'Jedna konkretna, mała sieć (2 wejścia → 2 neurony ukryte ReLU → 1 wyjście sigmoid) przez wszystkie ' +
      'etapy: czym różnią się role warstw, przejście w przód, funkcja straty, propagacja wsteczna z regułą ' +
      'łańcuchową krok po kroku, i spadek gradientu — wszystko na prawdziwych liczbach.',
  },

  theory,

  scenarios: [
    {
      id: 'architektura',
      title: '1. Architektura warstw',
      description: 'Czym różni się warstwa wejściowa, ukryta i wyjściowa — struktura, nie jeszcze liczby.',
      build: buildArchSteps,
      render: renderArch,
    },
    {
      id: 'forward-pass',
      title: '2. Przejście w przód',
      description: 'Ta sama sieć, konkretne liczby: od wejścia, przez warstwę ukrytą, do predykcji.',
      build: buildForwardSteps,
      render: renderForward,
    },
    {
      id: 'funkcja-straty',
      title: '3. Funkcja straty',
      description: 'Ile "kosztuje" predykcja sieci względem prawdziwej etykiety — binarna entropia krzyżowa.',
      build: buildLossSteps,
      render: renderLoss,
    },
    {
      id: 'propagacja-wsteczna',
      title: '4. Propagacja wsteczna',
      description: 'Reguła łańcuchowa krok po kroku, od wyjścia do warstwy ukrytej — centralny scenariusz.',
      build: buildBackpropSteps,
      render: renderBackprop,
    },
    {
      id: 'spadek-gradientu',
      title: '5. Aktualizacja wag',
      description: 'Spadek gradientu w akcji: nowe wagi i weryfikacja, że strata faktycznie spadła.',
      build: buildUpdateSteps,
      render: renderUpdate,
    },
  ],
};

export default module;

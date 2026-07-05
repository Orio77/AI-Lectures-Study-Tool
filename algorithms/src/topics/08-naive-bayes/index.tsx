import React from 'react';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { ProbabilityBar } from '../../sim/primitives/ProbabilityBar';
import { StateBadge } from '../../sim/primitives/StateBadge';
import { Legend } from '../../sim/primitives/Legend';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNY „ŚWIAT" dla scenariuszy 2, 3 i 4: mini-korpus recenzji filmowych
// (2 klasy: Pozytywna / Negatywna). Scenariusz 2 ZAKŁADA, że tabele P(c) i
// P(w|c) są już wyuczone (i pokazuje jak ich użyć przez MAP). Scenariusz 3
// cofa się i pokazuje SKĄD dokładnie te same liczby się wzięły (zliczanie).
// Scenariusz 4 bierze ten sam wyuczony model i klasyfikuje NOWY dokument,
// który celowo zawiera słowa niewidziane w treningu dla którejś klasy.
//
// Liczby są celowo tak dobrane, żeby dały się precyzyjnie zweryfikować:
// 3 dokumenty na klasę, po 3 słowa każdy, słownik |V|=8 słów.
// ═════════════════════════════════════════════════════════════════════════

type ClassId = 'P' | 'N';
const CLASS_COLOR: Record<ClassId, string> = { P: '#2563eb', N: '#dc2626' };
const CLASS_VARIANT: Record<ClassId, 'info' | 'error'> = { P: 'info', N: 'error' };

interface TrainingDoc {
  id: string;
  cls: ClassId;
  words: string[];
}

// Korpus treningowy — 3 recenzje „Pozytywne", 3 „Negatywne".
const TRAINING_CORPUS: TrainingDoc[] = [
  { id: 'd1', cls: 'P', words: ['świetny', 'film', 'wspaniały'] },
  { id: 'd2', cls: 'P', words: ['świetny', 'aktor', 'rewelacyjny'] },
  { id: 'd3', cls: 'P', words: ['wspaniały', 'aktor', 'rewelacyjny'] },
  { id: 'd4', cls: 'N', words: ['nudny', 'słaby', 'film'] },
  { id: 'd5', cls: 'N', words: ['słaby', 'aktor', 'okropny'] },
  { id: 'd6', cls: 'N', words: ['nudny', 'aktor', 'film'] },
];

// Kolejność słownika dobrana pedagogicznie: najpierw słowa "wyłącznie pozytywne",
// potem słowa dzielone przez obie klasy, na końcu słowa "wyłącznie negatywne".
const VOCAB_ORDER = ['świetny', 'wspaniały', 'rewelacyjny', 'film', 'aktor', 'nudny', 'słaby', 'okropny'];

function computeWordCounts(cls: ClassId): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const w of VOCAB_ORDER) counts[w] = 0;
  for (const doc of TRAINING_CORPUS) {
    if (doc.cls !== cls) continue;
    for (const w of doc.words) counts[w] = (counts[w] ?? 0) + 1;
  }
  return counts;
}

const WORD_COUNTS: Record<ClassId, Record<string, number>> = { P: computeWordCounts('P'), N: computeWordCounts('N') };
const TOTAL_WORDS: Record<ClassId, number> = {
  P: Object.values(WORD_COUNTS.P).reduce((a, b) => a + b, 0),
  N: Object.values(WORD_COUNTS.N).reduce((a, b) => a + b, 0),
};
const DOC_COUNT: Record<ClassId, number> = {
  P: TRAINING_CORPUS.filter((d) => d.cls === 'P').length,
  N: TRAINING_CORPUS.filter((d) => d.cls === 'N').length,
};
const PRIOR: Record<ClassId, number> = {
  P: DOC_COUNT.P / TRAINING_CORPUS.length,
  N: DOC_COUNT.N / TRAINING_CORPUS.length,
};

function rawLikelihood(word: string, cls: ClassId): number {
  return (WORD_COUNTS[cls][word] ?? 0) / TOTAL_WORDS[cls];
}
function laplaceLikelihood(word: string, cls: ClassId, alpha = 1): number {
  return ((WORD_COUNTS[cls][word] ?? 0) + alpha) / (TOTAL_WORDS[cls] + alpha * VOCAB_ORDER.length);
}
function fmt3(n: number): string {
  return n.toFixed(3);
}

// Mały, lokalny pomocnik SVG (NIE nowy prymityw — używany tylko w tym pliku)
// do porównania dwóch bardzo małych wyników (score), gdzie ProbabilityBar
// zaklejałby różnicę swoim minimalnym widocznym paskiem (MIN_VISIBLE=0.02).
// Szerokość paska skalujemy WZGLĘDEM WIĘKSZEJ z dwóch wartości, a nie względem 0..1.
function ScoreBar({
  x, y, width, label, value, maxValue, color, isZero, highlight,
}: {
  x: number; y: number; width: number; label: string; value: number; maxValue: number;
  color: string; isZero: boolean; highlight?: boolean;
}) {
  const frac = isZero ? 0 : Math.max(0.04, maxValue > 0 ? value / maxValue : 0);
  const fill = isZero ? '#ef4444' : color;
  return (
    <g>
      <text x={x} y={y - 6} fontSize={11} fill="#334155" fontWeight={highlight ? 'bold' : 'normal'}>{label}</text>
      <rect x={x} y={y} width={width} height={18} rx={3} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1} />
      <rect x={x} y={y} width={frac * width} height={18} rx={3} fill={fill} stroke={highlight ? '#1d4ed8' : undefined} strokeWidth={highlight ? 2 : 0} />
      {isZero && (
        <line x1={x} y1={y + 9} x2={x + width} y2={y + 9} stroke="#7f1d1d" strokeWidth={1.5} strokeDasharray="3,3" opacity={0.8} />
      )}
      <text x={x + width + 8} y={y + 13} fontSize={11} fontWeight={isZero ? 'bold' : 'normal'} fill={isZero ? '#b91c1c' : '#0f172a'}>
        {isZero ? '0 (dokładnie!)' : value.toExponential(2)}
      </text>
    </g>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Reguła Bayesa: intuicja na przykładzie diagnostycznym.
// Populacja 100 osób, choroba o rozpowszechnieniu 10%, test o czułości 90%
// i 10% fałszywych alarmów. Używamy "naturalnych częstości" (ile osób z ilu)
// zamiast gołych ułamków — to najskuteczniejszy sposób budowania intuicji.
// ═════════════════════════════════════════════════════════════════════════

type BayesStage =
  | 'intro' | 'population' | 'prior' | 'sensitivity' | 'falsePositive'
  | 'totalPositive' | 'formula' | 'posterior' | 'interpret' | 'bridge';

const BAYES_ORDER: BayesStage[] = [
  'intro', 'population', 'prior', 'sensitivity', 'falsePositive',
  'totalPositive', 'formula', 'posterior', 'interpret', 'bridge',
];

interface BayesRuleState {
  stage: BayesStage;
}

function bAtLeast(state: BayesRuleState, target: BayesStage): boolean {
  return BAYES_ORDER.indexOf(state.stage) >= BAYES_ORDER.indexOf(target);
}

function buildBayesRuleSteps(): Step<BayesRuleState>[] {
  const steps: Step<BayesRuleState>[] = [];
  const push = (stage: BayesStage, narration: string, caption: string) => {
    steps.push({ state: { stage }, narration, caption });
  };

  push(
    'intro',
    'Pytanie: pacjent dostaje WYNIK DODATNI testu na rzadką chorobę. Jakie jest prawdopodobieństwo, że ' +
      'pacjent NAPRAWDĘ jest chory? Intuicyjna (i, jak się okaże, mocno błędna) odpowiedź brzmi zwykle: ' +
      '„test jest w 90% skuteczny, więc 90%". Reguła Bayesa pokaże, dlaczego ta intuicja tak bardzo się ' +
      'myli — i to właśnie ta reguła jest fundamentem całego Naiwnego Klasyfikatora Bayesowskiego, który ' +
      'zobaczymy w kolejnych scenariuszach.',
    'Pytanie diagnostyczne',
  );

  push(
    'population',
    'Wyobraźmy sobie 100 losowych osób z populacji — każdy kwadracik na siatce to jedna osoba. Na razie ' +
      'nie wiemy o nich nic: nie wiemy, kto jest chory, ani kto miał test. Będziemy krok po kroku dzielić ' +
      'tę grupę zgodnie z tym, co wiemy statystycznie najpierw o samej chorobie, a potem o teście.',
    '100 osób z populacji',
  );

  push(
    'prior',
    'Z danych epidemiologicznych wiemy, że choroba występuje u 10% populacji — to jest PRIOR, ' +
      'P(choroba) = 0.1: nasze przekonanie o prawdopodobieństwie choroby ZANIM zobaczymy jakikolwiek ' +
      'wynik testu. 10 z 100 osób (pomarańczowe) jest chorych, 90 (szare) jest zdrowych — dzielimy grupę ' +
      'na podstawie samej wiedzy ogólnej o populacji, jeszcze bez żadnego testu.',
    'Prior: P(D) = 0.1',
  );

  push(
    'sensitivity',
    'Teraz uwzględniamy CZUŁOŚĆ testu: spośród osób NAPRAWDĘ chorych, test wykrywa 90% z nich — ' +
      'P(T+|choroba) = 0.9. To jest prawdopodobieństwo warunkowe (likelihood), łatwe do zmierzenia: ' +
      'wystarczy przebadać testem grupę osób, o których niezależnie wiadomo, że są chore, i policzyć, ' +
      'ilu z nich test faktycznie wykrył. Z 10 chorych: 9 (czerwone) dostaje wynik dodatni, 1 (nadal ' +
      'pomarańczowa) dostaje wynik FAŁSZYWIE ujemny — test jej nie wykrył.',
    'Czułość: P(T+|D) = 0.9',
  );

  push(
    'falsePositive',
    'Test nie jest jednak idealny w drugą stronę: spośród osób ZDROWYCH, 10% i tak dostaje wynik ' +
      'dodatni — P(T+|¬choroba) = 0.1, czyli odsetek fałszywych alarmów. To też jest likelihood, też ' +
      'mierzalny bezpośrednio (testujemy grupę osób znanych jako zdrowe). Z 90 zdrowych: 9 ' +
      '(pomarańczowe) dostaje fałszywie dodatni wynik, 81 (szare) dostaje poprawny wynik ujemny.',
    'Fałszywy alarm: P(T+|¬D) = 0.1',
  );

  push(
    'totalPositive',
    'Zbierzmy WSZYSTKIE osoby z wynikiem dodatnim, niezależnie od tego, czy naprawdę są chore: ' +
      '9 prawdziwie chorych + 9 fałszywie dodatnich zdrowych = 18 osób na 100. To jest P(T+) — ' +
      'prawdopodobieństwo CAŁKOWITE dodatniego wyniku: P(T+) = P(T+|D)·P(D) + P(T+|¬D)·P(¬D) = ' +
      '0.9·0.1 + 0.1·0.9 = 0.18. Te 18 osób to MIANOWNIK reguły Bayesa — wszystkie „światy", w których ' +
      'w ogóle mamy wynik dodatni do interpretowania.',
    'P(T+) = 0.18 (prawd. całkowite)',
  );

  push(
    'formula',
    'Teraz właściwa reguła Bayesa: P(choroba|T+) = P(T+|choroba)·P(choroba) / P(T+). Licznik to iloczyn ' +
      'tego, co ŁATWE do zmierzenia wprost (likelihood i prior); mianownik to P(T+) z poprzedniego kroku. ' +
      'Sens reguły: przekształca pytanie, na które nie umiemy odpowiedzieć wprost ("jakie jest ' +
      'P(choroba|T+)?"), w pytania, na które odpowiedzieć wprost UMIEMY ("jak często test wykrywa ' +
      'faktycznie chorych?", "jak często choroba w ogóle występuje?").',
    'Wzór: P(D|T+) = P(T+|D)·P(D)/P(T+)',
  );

  push(
    'posterior',
    'Podstawiamy: P(choroba|T+) = (0.9 · 0.1) / 0.18 = 0.09 / 0.18 = 0.5. Widać to też na obrazku: z 18 ' +
      'osób o wyniku dodatnim, tylko 9 jest naprawdę chorych — to dokładnie połowa, nie 90%! To jest ' +
      'POSTERIOR — przekonanie o chorobie PO uwzględnieniu wyniku testu, zaktualizowane względem priora ' +
      '(0.1) o informację niesioną przez wynik dodatni.',
    'Posterior: P(D|T+) = 0.5',
  );

  push(
    'interpret',
    'Dlaczego wynik jest tak zaskakujący? Bo choroba jest RZADKA (niski prior = 0.1): nawet test, który ' +
      'wygląda na „90% skuteczny" w obie strony, generuje w liczbach bezwzględnych tyle samo fałszywych ' +
      'alarmów (9) co prawdziwych wykryć (9) — właśnie dlatego, że zdrowych osób jest w populacji dużo ' +
      'więcej niż chorych. To klasyczny błąd bazowej stopy (base rate fallacy); reguła Bayesa systematycznie ' +
      'go koryguje, zamiast polegać na intuicji „procent skuteczności testu = procent pewności diagnozy".',
    'Interpretacja: baza rzadkości',
  );

  push(
    'bridge',
    'Ta sama struktura — posterior ∝ likelihood × prior — jest fundamentem Naiwnego Klasyfikatora ' +
      'Bayesowskiego. Zamiast „choroba" mamy KLASĘ c (np. recenzję „pozytywną"/„negatywną"), a zamiast ' +
      '„wynik testu" mamy CAŁY DOKUMENT d (jego słowa). Chcemy P(c|d), ale — tak jak tutaj — dużo łatwiej ' +
      'oszacować z danych treningowych P(d|c) (jak często dana klasa generuje takie słowa) oraz prior ' +
      'P(c). Problem: gdy d to wiele słów naraz, oszacowanie P(d|c) wprost jest niewykonalne — potrzebne ' +
      'będzie dodatkowe uproszczenie. Zobaczmy je w następnym scenariuszu.',
    'Most do Naiwnego Bayesa',
  );

  return steps;
}

// --- Rysowanie siatki 100 osób ---------------------------------------------
const GRID_COLS = 10;
const GRID_ORIGIN = { x: 30, y: 55 };
const GRID_PITCH = 16;
const GRID_SIZE = 13;

const COLOR_NEUTRAL = '#e2e8f0';
const COLOR_DISEASED = '#f59e0b';
const COLOR_HEALTHY = '#cbd5e1';
const COLOR_TRUE_POS = '#ef4444';
const COLOR_FALSE_POS = '#fb923c';

function squareFill(index: number, state: BayesRuleState): string {
  const isDiseased = index < 10;
  if (!bAtLeast(state, 'prior')) return COLOR_NEUTRAL;
  if (isDiseased) {
    if (!bAtLeast(state, 'sensitivity')) return COLOR_DISEASED;
    return index < 9 ? COLOR_TRUE_POS : COLOR_DISEASED; // index 9 = jedyny fałszywie ujemny
  }
  if (!bAtLeast(state, 'falsePositive')) return COLOR_HEALTHY;
  return index >= 10 && index < 19 ? COLOR_FALSE_POS : COLOR_HEALTHY;
}

function squareIsPositive(index: number): boolean {
  return index < 9 || (index >= 10 && index < 19);
}

function renderPopulationGrid(state: BayesRuleState): React.ReactNode {
  const squares = [];
  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / GRID_COLS);
    const col = i % GRID_COLS;
    const x = GRID_ORIGIN.x + col * GRID_PITCH;
    const y = GRID_ORIGIN.y + row * GRID_PITCH;
    const fill = squareFill(i, state);
    const highlight = bAtLeast(state, 'totalPositive') && squareIsPositive(i);
    squares.push(
      <rect
        key={i}
        x={x} y={y} width={GRID_SIZE} height={GRID_SIZE} rx={2}
        fill={fill}
        stroke={highlight ? '#1d4ed8' : '#94a3b8'}
        strokeWidth={highlight ? 1.6 : 0.5}
      />,
    );
  }
  return <g>{squares}</g>;
}

function renderBayesRule(state: BayesRuleState): React.ReactNode {
  const rowX = 320;
  const barW = 190;
  return (
    <>
      <text x={350} y={20} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Reguła Bayesa — przykład diagnostyczny
      </text>

      {renderPopulationGrid(state)}
      <text x={GRID_ORIGIN.x} y={GRID_ORIGIN.y + GRID_COLS * GRID_PITCH + 16} fontSize={10} fill="#64748b">
        100 osób z populacji (1 kwadrat = 1 osoba)
      </text>

      <Legend
        x={30} y={260}
        items={[
          { color: COLOR_HEALTHY, label: 'Zdrowy, wynik −' },
          { color: COLOR_DISEASED, label: 'Chory, bez wyniku / fałsz. −' },
          { color: COLOR_TRUE_POS, label: 'Chory, wynik + (prawdziwy)' },
          { color: COLOR_FALSE_POS, label: 'Zdrowy, wynik + (fałszywy)' },
        ]}
      />

      {bAtLeast(state, 'prior') && (
        <ProbabilityBar x={rowX} y={60} width={barW} label="PRIOR: P(choroba)" value={0.1} color="#f59e0b" />
      )}
      {bAtLeast(state, 'sensitivity') && (
        <ProbabilityBar x={rowX} y={105} width={barW} label="CZUŁOŚĆ: P(T+|choroba)" value={0.9} color="#ef4444" />
      )}
      {bAtLeast(state, 'falsePositive') && (
        <ProbabilityBar x={rowX} y={150} width={barW} label="FAŁSZ. ALARM: P(T+|¬choroba)" value={0.1} color="#fb923c" />
      )}
      {bAtLeast(state, 'totalPositive') && (
        <ProbabilityBar x={rowX} y={195} width={barW} label="P(T+) — prawd. całkowite" value={0.18} color="#3b82f6" />
      )}
      {bAtLeast(state, 'posterior') && (
        <ProbabilityBar
          x={rowX} y={245} width={barW} height={24}
          label="POSTERIOR: P(choroba|T+)" value={0.5} color="#7c3aed" highlight
        />
      )}

      {bAtLeast(state, 'formula') && (
        <text x={rowX} y={300} fontSize={11.5} fill="#334155" fontFamily="monospace">
          P(D|T+) = P(T+|D)·P(D) / P(T+)
        </text>
      )}
      {bAtLeast(state, 'posterior') && (
        <text x={rowX} y={320} fontSize={11.5} fill="#334155" fontFamily="monospace">
          = (0.9 × 0.1) / 0.18 = 0.5
        </text>
      )}

      {bAtLeast(state, 'interpret') && (
        <g>
          <rect x={rowX} y={335} width={330} height={44} rx={6} fill="#fef2f2" stroke="#fca5a5" />
          <text x={rowX + 10} y={352} fontSize={11} fill="#7f1d1d" fontWeight="bold">
            Naiwna intuicja: ~90%      Poprawnie (Bayes): 50%
          </text>
          <text x={rowX + 10} y={368} fontSize={10} fill="#7f1d1d">
            Test „90% trafny" ≠ „90% pewności" — choroba jest rzadka (błąd bazowej stopy).
          </text>
        </g>
      )}

      {bAtLeast(state, 'bridge') && (
        <text x={350} y={445} textAnchor="middle" fontSize={11} fontStyle="italic" fill="#475569">
          posterior ∝ likelihood × prior — dokładnie to samo napędza Naiwny Bayes →
        </text>
      )}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Niezależność cech i hipoteza MAP.
// Zakładamy, że P(c) i P(w|c) są JUŻ wyuczone (skąd dokładnie — scenariusz 3).
// Klasyfikujemy nowy dokument d = "film aktor" metodą MAP, z jawnym pokazaniem
// założenia naiwnej niezależności i tego, dlaczego P(d) można pominąć.
// ═════════════════════════════════════════════════════════════════════════

type MapStage =
  | 'setup' | 'priors' | 'likelihoods' | 'goal' | 'intractable'
  | 'assumption' | 'naiveWhy' | 'dropDenominator' | 'computeP' | 'computeN' | 'decide' | 'algorithm';

const MAP_ORDER: MapStage[] = [
  'setup', 'priors', 'likelihoods', 'goal', 'intractable',
  'assumption', 'naiveWhy', 'dropDenominator', 'computeP', 'computeN', 'decide', 'algorithm',
];

interface MapState {
  stage: MapStage;
}

function mAtLeast(state: MapState, target: MapStage): boolean {
  return MAP_ORDER.indexOf(state.stage) >= MAP_ORDER.indexOf(target);
}

const TEST_DOC_2 = ['film', 'aktor'];
const SCORE_2: Record<ClassId, number> = {
  P: PRIOR.P * rawLikelihood('film', 'P') * rawLikelihood('aktor', 'P'),
  N: PRIOR.N * rawLikelihood('film', 'N') * rawLikelihood('aktor', 'N'),
};

function buildMapSteps(): Step<MapState>[] {
  const steps: Step<MapState>[] = [];
  const push = (stage: MapStage, narration: string, caption: string) => {
    steps.push({ state: { stage }, narration, caption });
  };

  push(
    'setup',
    `Nowe zadanie: klasyfikacja tekstu. Mamy dwie klasy — Pozytywna i Negatywna recenzja filmu — oraz ` +
      `nowy dokument d = "${TEST_DOC_2.join(' ')}", który trzeba przypisać do jednej z nich. Zakładamy na ` +
      `razie, że mamy JUŻ wyuczone z danych treningowych dwie rzeczy: prior P(c) dla każdej klasy oraz ` +
      `warunkowe prawdopodobieństwa słów P(w|c). Skąd dokładnie te liczby się biorą, zobaczymy w ` +
      `następnym scenariuszu — teraz skupiamy się na tym, JAK ich użyć do podjęcia decyzji.`,
    'Nowy dokument do klasyfikacji',
  );

  push(
    'priors',
    `Prior każdej klasy: P(Pozytywna) = ${fmt3(PRIOR.P)}, P(Negatywna) = ${fmt3(PRIOR.N)} — u nas akurat ` +
      `po połowie (tyle samo recenzji obu typów w treningu), ale ogólnie prior odzwierciedla to, jak ` +
      `często dana klasa w ogóle występuje, jeszcze zanim spojrzymy na treść dokumentu.`,
    'Prior P(c)',
  );

  push(
    'likelihoods',
    `Potrzebujemy też P(w|c) dla słów z naszego dokumentu: P(film|Pozytywna) = ${fmt3(rawLikelihood('film', 'P'))}, ` +
      `P(film|Negatywna) = ${fmt3(rawLikelihood('film', 'N'))}, P(aktor|Pozytywna) = ${fmt3(rawLikelihood('aktor', 'P'))}, ` +
      `P(aktor|Negatywna) = ${fmt3(rawLikelihood('aktor', 'N'))}. Zwróć uwagę: żadna z tych wartości nie jest zerem — ` +
      `oba słowa pojawiały się w treningu dla obu klas (do problemu zerowych prawdopodobieństw dojdziemy w scenariuszu 4).`,
    'Likelihood P(w|c)',
  );

  push(
    'goal',
    'Celem jest hipoteza MAP (maximum a posteriori): wybieramy klasę, która maksymalizuje prawdopodobieństwo ' +
      'POSTERIORI, czyli prawdopodobieństwo klasy PO zobaczeniu dokumentu: c* = argmax_c P(c|d). Z reguły ' +
      'Bayesa (scenariusz 1): P(c|d) = P(d|c)·P(c) / P(d) — więc żeby policzyć argmax, potrzebujemy P(d|c) ' +
      'dla całego dokumentu d, nie tylko pojedynczych słów.',
    'Cel: hipoteza MAP',
  );

  push(
    'intractable',
    'Problem: P(d|c) to prawdopodobieństwo WSPÓLNE (joint) całej sekwencji słów naraz — P(film, aktor | c). ' +
      'Żeby oszacować je wprost z danych, potrzebowalibyśmy wielu przykładów w treningu zawierających ' +
      'DOKŁADNIE tę samą kombinację słów w tej samej konfiguracji — a przy dłuższych dokumentach i większym ' +
      'słowniku takich przykładów praktycznie nigdy nie ma. Wprost jest to nieoszacowalne.',
    'Problem: P(d|c) nieoszacowalne wprost',
  );

  push(
    'assumption',
    'Rozwiązanie: NAIWNE założenie warunkowej niezależności cech — udajemy, że słowa w dokumencie są ' +
      'od siebie niezależne, pod warunkiem znajomości klasy: P(d|c) ≈ Πᵢ P(wᵢ|c). Dla naszego dokumentu: ' +
      `P(film, aktor | c) ≈ P(film|c) · P(aktor|c). To sprowadza NIEOSZACOWALNE prawdopodobieństwo wspólne ` +
      'do iloczynu ŁATWYCH DO OSZACOWANIA prawdopodobieństw pojedynczych słów.',
    'Założenie: P(d|c) ≈ Π P(wᵢ|c)',
  );

  push(
    'naiveWhy',
    'Dlaczego to założenie nazywa się „naiwne"? Bo słowa w prawdziwym tekście NIE są niezależne — np. ' +
      '„nie" i „dobry" razem tworzą „nie dobry", co odwraca sens obu słów z osobna, a mimo to Naiwny ' +
      'Bayes policzy P(nie|c)·P(dobry|c) tak, jakby te dwa słowa nic o sobie nawzajem nie wiedziały. To ' +
      'realne uproszczenie modelu — a mimo to, co zaskakujące, w praktyce klasyfikator zwykle nadal działa ' +
      'zaskakująco dobrze (bo do samej decyzji „która klasa wygrywa" nie zawsze potrzeba idealnie dokładnych ' +
      'prawdopodobieństw, wystarczy dobra kolejność między klasami).',
    'Dlaczego „naiwne": słowa NIE są niezależne',
  );

  push(
    'dropDenominator',
    'Wracamy do wzoru MAP: c* = argmax_c P(d|c)·P(c) / P(d). Mianownik P(d) jest TAKI SAM dla każdej ' +
      'rozważanej klasy (to ten sam, ustalony dokument d) — więc nie wpływa na to, KTÓRA klasa wygrywa ' +
      'porównanie, i można go pominąć: c* = argmax_c [P(d|c)·P(c)] = argmax_c [P(c) · Πᵢ P(wᵢ|c)]. To ' +
      'jest dokładnie ten wzór, który za chwilę policzymy liczbowo dla obu klas.',
    'P(d) można pominąć w argmax',
  );

  push(
    'computeP',
    `Liczymy dla klasy Pozytywna: score(Pozytywna) = P(P)·P(film|P)·P(aktor|P) = ${fmt3(PRIOR.P)} · ` +
      `${fmt3(rawLikelihood('film', 'P'))} · ${fmt3(rawLikelihood('aktor', 'P'))} ≈ ${SCORE_2.P.toExponential(2)}.`,
    `score(Pozytywna) ≈ ${SCORE_2.P.toExponential(2)}`,
  );

  push(
    'computeN',
    `Liczymy dla klasy Negatywna: score(Negatywna) = P(N)·P(film|N)·P(aktor|N) = ${fmt3(PRIOR.N)} · ` +
      `${fmt3(rawLikelihood('film', 'N'))} · ${fmt3(rawLikelihood('aktor', 'N'))} ≈ ${SCORE_2.N.toExponential(2)}. To ` +
      'dwa razy więcej niż score(Pozytywna) — mimo identycznego priora, słowo "aktor" ma tu tę samą wagę ' +
      'w obu klasach, ale "film" jest wyraźnie częstsze w kontekście Negatywnej w naszym korpusie.',
    `score(Negatywna) ≈ ${SCORE_2.N.toExponential(2)}`,
  );

  push(
    'decide',
    `argmax_c score(c) → Negatywna wygrywa (${SCORE_2.N.toExponential(2)} > ${SCORE_2.P.toExponential(2)}). Dokument ` +
      '"film aktor" zostaje sklasyfikowany jako recenzja Negatywna — nie dlatego, że oba słowa są ' +
      '"negatywne" same w sobie (są neutralne), tylko dlatego, że w NASZYM korpusie treningowym ta ' +
      'konkretna kombinacja częstości nieznacznie faworyzuje tę klasę.',
    'Decyzja: Negatywna',
  );

  push(
    'algorithm',
    'To jest dokładnie „algorytm klasyfikacji NB": dla NOWEGO dokumentu d, dla każdej klasy c policz ' +
      'score(c) = P(c) · Πw∈d∩V P(w|c) (tylko dla słów, które są w słowniku V — inne się pomija), a na ' +
      'końcu zwróć klasę o największym score. To cała klasyfikacja — żadnego trenowania w locie, tylko ' +
      'odczyt gotowych tabel P(c) i P(w|c) oraz jedno mnożenie. W następnym scenariuszu zobaczymy, jak ' +
      'dokładnie te tabele powstają z korpusu treningowego.',
    'Algorytm klasyfikacji NB',
  );

  return steps;
}

function renderMap(state: MapState): React.ReactNode {
  const colP = { x: 40, w: 290 };
  const colN = { x: 370, w: 290 };
  const showScoreP = mAtLeast(state, 'computeP');
  const showScoreN = mAtLeast(state, 'computeN');
  const maxScore = Math.max(SCORE_2.P, SCORE_2.N);

  return (
    <>
      <text x={350} y={18} textAnchor="middle" fontSize={13.5} fontWeight="bold" fill="#0f172a">
        Niezależność cech i hipoteza MAP
      </text>
      <text x={350} y={36} textAnchor="middle" fontSize={12} fontFamily="monospace" fill="#334155">
        d = &quot;{TEST_DOC_2.join(' ')}&quot;
      </text>

      {/* Kolumna Pozytywna */}
      <StateBadge x={colP.x + colP.w / 2} y={62} label="Pozytywna" variant={CLASS_VARIANT.P} width={120} />
      {mAtLeast(state, 'priors') && (
        <ProbabilityBar x={colP.x} y={85} width={colP.w - 90} label="P(c)" value={PRIOR.P} color={CLASS_COLOR.P} />
      )}
      {mAtLeast(state, 'likelihoods') && (
        <>
          <ProbabilityBar x={colP.x} y={122} width={colP.w - 90} label="P(film|c)" value={rawLikelihood('film', 'P')} color={CLASS_COLOR.P} />
          <ProbabilityBar x={colP.x} y={159} width={colP.w - 90} label="P(aktor|c)" value={rawLikelihood('aktor', 'P')} color={CLASS_COLOR.P} />
        </>
      )}
      {showScoreP && (
        <ScoreBar x={colP.x} y={205} width={colP.w - 90} label="score(Pozytywna)" value={SCORE_2.P} maxValue={maxScore} color={CLASS_COLOR.P} isZero={false} highlight={mAtLeast(state, 'decide') && SCORE_2.P > SCORE_2.N} />
      )}

      {/* Kolumna Negatywna */}
      <StateBadge x={colN.x + colN.w / 2} y={62} label="Negatywna" variant={CLASS_VARIANT.N} width={120} />
      {mAtLeast(state, 'priors') && (
        <ProbabilityBar x={colN.x} y={85} width={colN.w - 90} label="P(c)" value={PRIOR.N} color={CLASS_COLOR.N} />
      )}
      {mAtLeast(state, 'likelihoods') && (
        <>
          <ProbabilityBar x={colN.x} y={122} width={colN.w - 90} label="P(film|c)" value={rawLikelihood('film', 'N')} color={CLASS_COLOR.N} />
          <ProbabilityBar x={colN.x} y={159} width={colN.w - 90} label="P(aktor|c)" value={rawLikelihood('aktor', 'N')} color={CLASS_COLOR.N} />
        </>
      )}
      {showScoreN && (
        <ScoreBar x={colN.x} y={205} width={colN.w - 90} label="score(Negatywna)" value={SCORE_2.N} maxValue={maxScore} color={CLASS_COLOR.N} isZero={false} highlight={mAtLeast(state, 'decide') && SCORE_2.N > SCORE_2.P} />
      )}

      {/* Pasek pojęciowy — pokazuje TYLKO bieżący etap wyjaśnienia */}
      <g>
        <rect x={30} y={250} width={640} height={68} rx={6} fill="#f8fafc" stroke="#e2e8f0" />
        {state.stage === 'goal' && (
          <>
            <text x={45} y={270} fontSize={11.5} fill="#0f172a" fontFamily="monospace">CEL: c* = argmax_c P(c|d)</text>
            <text x={45} y={288} fontSize={11.5} fill="#0f172a" fontFamily="monospace">= argmax_c P(d|c)·P(c) / P(d)</text>
          </>
        )}
        {state.stage === 'intractable' && (
          <>
            <text x={45} y={270} fontSize={11.5} fill="#b91c1c" fontFamily="monospace">PROBLEM: P(d|c) = P(film,aktor|c) — łączne,</text>
            <text x={45} y={288} fontSize={11.5} fill="#b91c1c" fontFamily="monospace">wprost nieoszacowalne z małych danych</text>
          </>
        )}
        {state.stage === 'assumption' && (
          <>
            <text x={45} y={270} fontSize={11.5} fill="#0f172a" fontFamily="monospace">ZAŁOŻENIE NAIWNE: P(d|c) ≈ Πᵢ P(wᵢ|c)</text>
            <text x={45} y={288} fontSize={11.5} fill="#0f172a" fontFamily="monospace">P(film,aktor|c) ≈ P(film|c) · P(aktor|c)</text>
          </>
        )}
        {state.stage === 'naiveWhy' && (
          <>
            <text x={45} y={270} fontSize={11.5} fill="#b45309" fontFamily="monospace">„nie" + „dobry" ≠ niezależne (zmieniają sens</text>
            <text x={45} y={288} fontSize={11.5} fill="#b45309" fontFamily="monospace">razem) — NB i tak liczy je osobno. Stąd „naiwny".</text>
          </>
        )}
        {state.stage === 'dropDenominator' && (
          <>
            <text x={45} y={270} fontSize={11.5} fill="#0f172a" fontFamily="monospace">P(d) TAKIE SAMO dla każdej klasy → pomijamy:</text>
            <text x={45} y={288} fontSize={11.5} fill="#0f172a" fontFamily="monospace">c* = argmax_c [P(c) · Πᵢ P(wᵢ|c)]</text>
          </>
        )}
        {(state.stage === 'computeP' || state.stage === 'computeN' || state.stage === 'decide') && (
          <>
            <text x={45} y={270} fontSize={11.5} fill="#0f172a" fontFamily="monospace">
              score(P) = P(P)·P(film|P)·P(aktor|P) ≈ {SCORE_2.P.toExponential(2)}
            </text>
            <text x={45} y={288} fontSize={11.5} fill="#0f172a" fontFamily="monospace">
              score(N) = P(N)·P(film|N)·P(aktor|N) ≈ {SCORE_2.N.toExponential(2)}
            </text>
          </>
        )}
        {state.stage === 'algorithm' && (
          <>
            <text x={45} y={266} fontSize={11} fill="#0f172a" fontFamily="monospace">ALGORYTM KLASYFIKACJI NB: dla każdej klasy c:</text>
            <text x={45} y={282} fontSize={11} fill="#0f172a" fontFamily="monospace">  score(c) ← P(c) · Π P(w|c), w ∈ d ∩ V</text>
            <text x={45} y={298} fontSize={11} fill="#0f172a" fontFamily="monospace">zwróć argmax_c score(c)</text>
          </>
        )}
        {(state.stage === 'setup' || state.stage === 'priors' || state.stage === 'likelihoods') && (
          <text x={45} y={280} fontSize={11.5} fill="#64748b">
            (dalsze kroki pokażą cel MAP, problem niezależności i finalną decyzję)
          </text>
        )}
      </g>

      {mAtLeast(state, 'decide') && (
        <g>
          <rect x={200} y={330} width={300} height={30} rx={6} fill="#fee2e2" stroke="#dc2626" />
          <text x={350} y={350} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#991b1b">
            argmax → Negatywna
          </text>
        </g>
      )}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Algorytm uczenia NB: skąd biorą się P(c) i P(w|c).
// Ten sam korpus, te same 6 dokumentów — pokazujemy zliczanie krok po kroku,
// dokument po dokumencie, aż do dokładnie tych samych liczb użytych w scen. 2.
// ═════════════════════════════════════════════════════════════════════════

type LearnStage =
  | 'corpusIntro' | 'vocab' | 'priorCount'
  | 'absorbP1' | 'absorbP2' | 'absorbP3'
  | 'absorbN1' | 'absorbN2' | 'absorbN3'
  | 'estimate' | 'pseudocode' | 'bridge';

const LEARN_ORDER: LearnStage[] = [
  'corpusIntro', 'vocab', 'priorCount',
  'absorbP1', 'absorbP2', 'absorbP3',
  'absorbN1', 'absorbN2', 'absorbN3',
  'estimate', 'pseudocode', 'bridge',
];

interface LearnState {
  stage: LearnStage;
}

function lAtLeast(state: LearnState, target: LearnStage): boolean {
  return LEARN_ORDER.indexOf(state.stage) >= LEARN_ORDER.indexOf(target);
}

const ABSORB_STAGES: LearnStage[] = ['absorbP1', 'absorbP2', 'absorbP3', 'absorbN1', 'absorbN2', 'absorbN3'];

function partialCounts(stage: LearnStage): Record<ClassId, Record<string, number>> {
  const counts: Record<ClassId, Record<string, number>> = {
    P: Object.fromEntries(VOCAB_ORDER.map((w) => [w, 0])) as Record<string, number>,
    N: Object.fromEntries(VOCAB_ORDER.map((w) => [w, 0])) as Record<string, number>,
  };
  const stageIdx = LEARN_ORDER.indexOf(stage);
  ABSORB_STAGES.forEach((absStage, i) => {
    if (LEARN_ORDER.indexOf(absStage) <= stageIdx) {
      const doc = TRAINING_CORPUS[i];
      for (const w of doc.words) counts[doc.cls][w] += 1;
    }
  });
  return counts;
}

function buildLearningSteps(): Step<LearnState>[] {
  const steps: Step<LearnState>[] = [];
  const push = (stage: LearnStage, narration: string, caption: string) => {
    steps.push({ state: { stage }, narration, caption });
  };

  push(
    'corpusIntro',
    'W poprzednim scenariuszu użyliśmy gotowych tabel P(c) i P(w|c) — teraz cofamy się i pokazujemy, ' +
      'skąd DOKŁADNIE się wzięły. „Algorytm uczenia" Naiwnego Bayesa nie ma nic wspólnego z gradientowym ' +
      'dopasowywaniem wag jak w sieciach neuronowych — polega WYŁĄCZNIE na ZLICZANIU częstości w małym, ' +
      'ręcznie oznaczonym korpusie treningowym: 6 recenzji, po 3 oznaczone jako Pozytywna i Negatywna.',
    'Korpus treningowy: 6 dokumentów',
  );

  push(
    'vocab',
    `Pierwszy krok: zbuduj SŁOWNIK V — zbiór wszystkich unikalnych słów występujących w CAŁYM korpusie ` +
      `(obu klas razem), niezależnie od etykiety. U nas V = {${VOCAB_ORDER.join(', ')}}, czyli |V| = ` +
      `${VOCAB_ORDER.length}. Ten słownik będzie potrzebny nie tylko do zliczania, ale też później do ` +
      'wygładzania Laplace\'a (scenariusz 4) — tam |V| pojawi się wprost we wzorze.',
    `Słownik V, |V| = ${VOCAB_ORDER.length}`,
  );

  push(
    'priorCount',
    `Drugi krok: policz PRIOR każdej klasy — po prostu udział dokumentów danej klasy w całym korpusie. ` +
      `P(Pozytywna) = ${DOC_COUNT.P}/${TRAINING_CORPUS.length} = ${fmt3(PRIOR.P)}, P(Negatywna) = ` +
      `${DOC_COUNT.N}/${TRAINING_CORPUS.length} = ${fmt3(PRIOR.N)}. Żadnych prawdopodobieństw słów jeszcze ` +
      'nie liczymy — to tylko licznik dokumentów.',
    'P(c) = liczba dok. klasy / wszystkie',
  );

  const p1 = TRAINING_CORPUS[0];
  push(
    'absorbP1',
    `Trzeci krok: dla klasy Pozytywna, „skleil" wszystkie jej dokumenty w jeden wielki tekst i licz ` +
      `wystąpienia każdego słowa. Zaczynamy od dokumentu ${p1.id} ("${p1.words.join(' ')}"): każde z tych ` +
      'trzech słów dostaje licznik +1 w kolumnie Pozytywna tabeli obok.',
    `${p1.id} → licznik Pozytywna +1 dla każdego słowa`,
  );
  const p2 = TRAINING_CORPUS[1];
  push(
    'absorbP2',
    `Dokument ${p2.id} ("${p2.words.join(' ')}"): kolejne +1 dla "świetny" (teraz 2), "aktor" (1), ` +
      '"rewelacyjny" (1, nowe słowo w tej klasie). Liczniki się KUMULUJĄ — nie zaczynamy od zera przy ' +
      'każdym dokumencie.',
    `${p2.id} → liczniki kumulują się`,
  );
  const p3 = TRAINING_CORPUS[2];
  push(
    'absorbP3',
    `Ostatni dokument klasy Pozytywna, ${p3.id} ("${p3.words.join(' ')}"): "wspaniały" → 2, "aktor" → 2, ` +
      `"rewelacyjny" → 2. Klasa Pozytywna ma teraz KOMPLETNE liczniki. Suma wszystkich liczników = ` +
      `${TOTAL_WORDS.P} — to CAŁKOWITA liczba słów (z powtórzeniami) we wszystkich dokumentach tej klasy, ` +
      'i będzie potrzebna jako mianownik przy liczeniu P(w|Pozytywna).',
    `Pozytywna: liczniki kompletne, Σ=${TOTAL_WORDS.P}`,
  );

  const n1 = TRAINING_CORPUS[3];
  push(
    'absorbN1',
    `Dokładnie to samo robimy dla klasy Negatywna, niezależnie od klasy Pozytywna (osobna kolumna, osobne ` +
      `liczniki). Dokument ${n1.id} ("${n1.words.join(' ')}"): "nudny", "słaby", "film" dostają +1 w ` +
      'kolumnie Negatywna.',
    `${n1.id} → licznik Negatywna +1 dla każdego słowa`,
  );
  const n2 = TRAINING_CORPUS[4];
  push(
    'absorbN2',
    `Dokument ${n2.id} ("${n2.words.join(' ')}"): "słaby" → 2, "aktor" → 1 (pierwsze wystąpienie w tej ` +
      'klasie), "okropny" → 1.',
    `${n2.id} → liczniki kumulują się`,
  );
  const n3 = TRAINING_CORPUS[5];
  push(
    'absorbN3',
    `Ostatni dokument, ${n3.id} ("${n3.words.join(' ')}"): "nudny" → 2, "aktor" → 2, "film" → 2. Klasa ` +
      `Negatywna ma teraz komplet liczników, Σ = ${TOTAL_WORDS.N}. Zwróć uwagę: "świetny", "wspaniały" i ` +
      '"rewelacyjny" mają w tej klasie licznik 0 — nigdy nie wystąpiły w żadnej negatywnej recenzji ' +
      'treningowej. To będzie źródłem problemu w scenariuszu 4.',
    `Negatywna: liczniki kompletne, Σ=${TOTAL_WORDS.N}`,
  );

  push(
    'estimate',
    'Ostatni krok uczenia: zamień surowe liczniki na prawdopodobieństwa warunkowe przez estymację MLE ' +
      '(maximum likelihood): P(w|c) = count(w, klasa c) / Σ słów w klasie c. Np. P(aktor|Pozytywna) = ' +
      `2/${TOTAL_WORDS.P} ≈ ${fmt3(rawLikelihood('aktor', 'P'))}. Te dokładnie te liczby (dla wszystkich 8 słów × ` +
      '2 klasy) zostały użyte w scenariuszu 2 do klasyfikacji dokumentu "film aktor".',
    'P(w|c) = count(w,c) / Σ_c (MLE)',
  );

  push(
    'pseudocode',
    'Podsumowanie jako pseudokod „algorytmu uczenia NB": (1) V ← unikalne słowa całego korpusu; ' +
      '(2) dla każdej klasy c: policz P(c) jako udział dokumentów klasy c; skoncatenuj wszystkie ' +
      'dokumenty klasy c w Text_c; policz n_c = liczba słów (z powtórzeniami) w Text_c; (3) dla każdego ' +
      'słowa w ∈ V: P(w|c) ← count(w, Text_c) / n_c. To WSZYSTKO — jeden przebieg po korpusie, żadnej ' +
      'iteracyjnej optymalizacji.',
    'Pseudokod: algorytm uczenia NB',
  );

  push(
    'bridge',
    'Właśnie te tabele P(c) i P(w|c) — a konkretnie ich SUROWA, niewygładzona wersja MLE — zostały użyte ' +
      'w scenariuszu 2. Ale co się stanie, gdy nowy dokument testowy zawiera słowo, które w treningu miało ' +
      'licznik 0 dla którejś klasy (jak "świetny" czy "nudny" powyżej)? Zobaczmy to w następnym, ' +
      'kluczowym scenariuszu.',
    'Most: co z licznikami = 0?',
  );

  return steps;
}

function renderLearning(state: LearnState): React.ReactNode {
  const counts = partialCounts(state.stage);
  const showEstimate = lAtLeast(state, 'estimate');
  const showPseudocode = state.stage === 'pseudocode' || state.stage === 'bridge';

  const docY = (i: number) => 48 + i * 34;

  return (
    <>
      <text x={350} y={16} textAnchor="middle" fontSize={13.5} fontWeight="bold" fill="#0f172a">
        Algorytm uczenia NB: zliczanie częstości w korpusie
      </text>

      {/* Lewa kolumna: korpus LUB pseudokod (wzajemnie się wykluczają) */}
      {!showPseudocode ? (
        <g>
          {TRAINING_CORPUS.map((doc, i) => {
            const activeStage = ABSORB_STAGES[i];
            const isActive = state.stage === activeStage;
            const isDone = LEARN_ORDER.indexOf(activeStage) < LEARN_ORDER.indexOf(state.stage)
              || LEARN_ORDER.indexOf(activeStage) === LEARN_ORDER.indexOf(state.stage);
            const color = doc.cls === 'P' ? CLASS_COLOR.P : CLASS_COLOR.N;
            return (
              <g key={doc.id}>
                <rect
                  x={20} y={docY(i)} width={250} height={28} rx={5}
                  fill={isActive ? '#fffbeb' : '#f8fafc'}
                  stroke={isDone ? color : '#cbd5e1'}
                  strokeWidth={isActive ? 2.2 : 1}
                  opacity={lAtLeast(state, 'absorbP1') ? 1 : 0.5}
                />
                <text x={28} y={docY(i) + 18} fontSize={10.5} fontFamily="monospace" fill={isDone ? '#0f172a' : '#94a3b8'}>
                  {doc.id} [{doc.cls}]: {doc.words.join(', ')}
                </text>
              </g>
            );
          })}
          {lAtLeast(state, 'vocab') && (
            <text x={20} y={docY(6) + 10} fontSize={10.5} fill="#334155">
              V = {'{' + VOCAB_ORDER.join(', ') + '}'} (|V|={VOCAB_ORDER.length})
            </text>
          )}
          {lAtLeast(state, 'priorCount') && (
            <text x={20} y={docY(6) + 30} fontSize={10.5} fontFamily="monospace" fill="#334155">
              P(Poz.)={fmt3(PRIOR.P)}  P(Neg.)={fmt3(PRIOR.N)}
            </text>
          )}
        </g>
      ) : (
        <g>
          <rect x={20} y={44} width={270} height={190} rx={6} fill="#0f172a" />
          {[
            'ALGORYTM UCZENIA NB:',
            'V ← unikalne słowa(korpus)',
            'dla każdej klasy c:',
            '  P(c) ← |dok. klasy c| / |dok|',
            '  Text_c ← złącz dok. klasy c',
            '  n_c ← liczba słów w Text_c',
            '  dla w w V:',
            '    P(w|c) ← count(w,Text_c)/n_c',
          ].map((line, i) => (
            <text key={i} x={32} y={68 + i * 20} fontSize={10.5} fontFamily="monospace" fill="#e2e8f0">
              {line}
            </text>
          ))}
        </g>
      )}

      {/* Prawa kolumna: tabela liczników / prawdopodobieństw */}
      <g>
        <text x={330} y={44} fontSize={11} fontWeight="bold" fill="#334155">słowo</text>
        <text x={470} y={44} fontSize={11} fontWeight="bold" fill={CLASS_COLOR.P}>Pozytywna</text>
        <text x={575} y={44} fontSize={11} fontWeight="bold" fill={CLASS_COLOR.N}>Negatywna</text>
        <line x1={330} y1={50} x2={670} y2={50} stroke="#cbd5e1" />
        {VOCAB_ORDER.map((w, i) => {
          const y = 68 + i * 22;
          const cP = counts.P[w];
          const cN = counts.N[w];
          const textP = showEstimate ? `${cP}/${TOTAL_WORDS.P}≈${fmt3(rawLikelihood(w, 'P'))}` : String(cP);
          const textN = showEstimate ? `${cN}/${TOTAL_WORDS.N}≈${fmt3(rawLikelihood(w, 'N'))}` : String(cN);
          return (
            <g key={w}>
              <text x={330} y={y} fontSize={10.5} fontFamily="monospace" fill="#334155">{w}</text>
              <text x={470} y={y} fontSize={10.5} fontFamily="monospace" fill={cP > 0 ? CLASS_COLOR.P : '#94a3b8'}>{textP}</text>
              <text x={575} y={y} fontSize={10.5} fontFamily="monospace" fill={cN > 0 ? CLASS_COLOR.N : '#94a3b8'}>{textN}</text>
            </g>
          );
        })}
        <line x1={330} y1={68 + VOCAB_ORDER.length * 22 - 6} x2={670} y2={68 + VOCAB_ORDER.length * 22 - 6} stroke="#cbd5e1" />
        <text x={330} y={68 + VOCAB_ORDER.length * 22 + 12} fontSize={10.5} fontWeight="bold" fill="#334155">
          Σ
        </text>
        <text x={470} y={68 + VOCAB_ORDER.length * 22 + 12} fontSize={10.5} fontWeight="bold" fontFamily="monospace" fill={CLASS_COLOR.P}>
          {lAtLeast(state, 'absorbP3') ? TOTAL_WORDS.P : Object.values(counts.P).reduce((a, b) => a + b, 0)}
        </text>
        <text x={575} y={68 + VOCAB_ORDER.length * 22 + 12} fontSize={10.5} fontWeight="bold" fontFamily="monospace" fill={CLASS_COLOR.N}>
          {lAtLeast(state, 'absorbN3') ? TOTAL_WORDS.N : Object.values(counts.N).reduce((a, b) => a + b, 0)}
        </text>
      </g>

      <Legend
        x={20} y={412}
        items={[
          { color: CLASS_COLOR.P, label: 'Dokument / słowo klasy Pozytywna' },
          { color: CLASS_COLOR.N, label: 'Dokument / słowo klasy Negatywna' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 4 — Zero prawdopodobieństwa vs niedomiar zmiennoprzecinkowy.
// Ta sama wyuczona (scenariusz 3) tabela P(c)/P(w|c). Nowy dokument testowy
// zawiera słowa niewidziane w treningu dla którejś klasy → zero → wygładzanie
// Laplace'a. Osobno: DŁUGI dokument → mnożenie wielu małych liczb → niedomiar
// zmiennoprzecinkowy (INNY problem!) → praca w przestrzeni logarytmów.
// ═════════════════════════════════════════════════════════════════════════

const TEST_WORDS_4 = ['wspaniały', 'nudny', 'film'];

function rawScore4(cls: ClassId, wordsCount: number): number {
  let p = PRIOR[cls];
  for (let i = 0; i < wordsCount; i++) p *= rawLikelihood(TEST_WORDS_4[i], cls);
  return p;
}
function laplaceScore4(cls: ClassId, wordsCount: number): number {
  let p = PRIOR[cls];
  for (let i = 0; i < wordsCount; i++) p *= laplaceLikelihood(TEST_WORDS_4[i], cls);
  return p;
}

const RAW_SCORE_4: Record<ClassId, number> = { P: rawScore4('P', 3), N: rawScore4('N', 3) };
const LAPLACE_SCORE_4: Record<ClassId, number> = { P: laplaceScore4('P', 3), N: laplaceScore4('N', 3) };

interface UnderflowCheckpoint { n: number; product: number; }
// Ilustracyjnie: dokument z n słowami, każde P(w|c) ≈ 0.05 (typowa wartość PO wygładzeniu).
const UNDERFLOW_CHECKPOINTS: UnderflowCheckpoint[] = [
  { n: 10, product: 9.77e-14 },
  { n: 50, product: 8.88e-66 },
  { n: 150, product: 7.01e-196 },
  { n: 200, product: 6.22e-261 },
  { n: 230, product: 5.8e-300 },
  { n: 250, product: 0 },
];

type Part4Section = 'zero' | 'underflow';

interface Part4State {
  section: Part4Section;
  wordsRevealed: number; // 0..3, dla sekcji 'zero'
  smoothed: boolean;
  showFormula: boolean;
  showScores: boolean;
  showConclusion: boolean;
  underflowStep: number; // 0..8, dla sekcji 'underflow'
}

function mkZeroState(overrides: Partial<Part4State>): Part4State {
  return {
    section: 'zero', wordsRevealed: 0, smoothed: false, showFormula: false,
    showScores: false, showConclusion: false, underflowStep: 0,
    ...overrides,
  };
}
function mkUnderflowState(underflowStep: number): Part4State {
  return {
    section: 'underflow', wordsRevealed: 3, smoothed: true, showFormula: true,
    showScores: true, showConclusion: true, underflowStep,
  };
}

function buildZeroUnderflowSteps(): Step<Part4State>[] {
  const steps: Step<Part4State>[] = [];
  const testDocStr = TEST_WORDS_4.join(' ');

  steps.push({
    state: mkZeroState({}),
    narration:
      'Wracamy do modelu wyuczonego w scenariuszu 3 (surowe, niewygładzone MLE). Nowy dokument testowy: ' +
      `d = "${testDocStr}". Sprawdźmy, jak Naiwny Bayes go sklasyfikuje.`,
    caption: 'Nowy dokument testowy',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 1 }),
    narration:
      `Pierwsze słowo, "wspaniały": w treningu klasy Pozytywna wystąpiło 2 razy na ${TOTAL_WORDS.P} słów → ` +
      `P(wspaniały|Pozytywna) = ${fmt3(rawLikelihood('wspaniały', 'P'))}. Ale w klasie Negatywna NIGDY nie ` +
      'wystąpiło (licznik = 0) → surowe MLE daje P(wspaniały|Negatywna) = 0/9 = DOKŁADNIE ZERO. To nie jest ' +
      '„bardzo mało prawdopodobne" — to jest zero.',
    caption: 'P(wspaniały|Negatywna) = 0',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 2 }),
    narration:
      'Drugie słowo, "nudny", ma odwrotny problem: nigdy nie wystąpiło w klasie Pozytywna → ' +
      `P(nudny|Pozytywna) = 0/${TOTAL_WORDS.P} = 0, a w klasie Negatywna wystąpiło 2 razy → ` +
      `P(nudny|Negatywna) = ${fmt3(rawLikelihood('nudny', 'N'))}. Mamy więc PO JEDNYM zerowym oszacowaniu w ` +
      'KAŻDEJ z dwóch klas jednocześnie.',
    caption: 'P(nudny|Pozytywna) = 0',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3 }),
    narration:
      `Trzecie słowo, "film", jest neutralne — wystąpiło w OBU klasach (P(film|Pozytywna)=${fmt3(rawLikelihood('film', 'P'))}, ` +
      `P(film|Negatywna)=${fmt3(rawLikelihood('film', 'N'))}), więc samo w sobie nie stwarza żadnego problemu.`,
    caption: 'P(film|·) — oba niezerowe',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3, showScores: true }),
    narration:
      `Liczymy wynik MAP: score(Pozytywna) = P(P)·P(wspaniały|P)·P(nudny|P)·P(film|P) = ${fmt3(PRIOR.P)}·` +
      `${fmt3(rawLikelihood('wspaniały', 'P'))}·0·${fmt3(rawLikelihood('film', 'P'))} = 0 — czynnik zero „zabija" ` +
      'cały iloczyn, całkowicie ignorując fakt, że pozostałe czynniki były sensowne i niezerowe. Identycznie: ' +
      `score(Negatywna) = ${fmt3(PRIOR.N)}·0·${fmt3(rawLikelihood('nudny', 'N'))}·${fmt3(rawLikelihood('film', 'N'))} = 0.`,
    caption: 'score(P) = 0, score(N) = 0',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3, showScores: true, showConclusion: true }),
    narration:
      'Obie klasy wyszły DOKŁADNIE zero — remis, którego nie da się rozstrzygnąć (argmax nie ma ' +
      'jednoznacznego zwycięzcy). To ekstremalny, ale bardzo pouczający wariant PROBLEMU ZEROWEGO ' +
      'PRAWDOPODOBIEŃSTWA: wystarczy JEDNO nigdy-niewidziane skojarzenie słowo-klasa, żeby zniszczyć CAŁY ' +
      'iloczyn — niezależnie od tego, jak mocne byłyby pozostałe dowody w dokumencie (tu akurat trafiły się ' +
      'dwa takie słowa naraz, ale wystarczyłoby jedno).',
    caption: 'Problem zerowego prawdopodobieństwa',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3, showFormula: true }),
    narration:
      'Rozwiązanie: WYGŁADZANIE LAPLACE\'A (add-one smoothing). Idea: udajemy, że KAŻDE słowo słownika ' +
      'wystąpiło w KAŻDEJ klasie o jeden raz więcej, niż faktycznie zaobserwowano — dodajemy „fantomową" ' +
      'jedną obserwację do każdego licznika. Wzór: P(w|c) = (count(w,c) + 1) / (n_c + |V|), gdzie |V| to ' +
      `rozmiar całego słownika (u nas ${VOCAB_ORDER.length}) dodany w mianowniku, żeby rozkład dalej sumował się do 1.`,
    caption: 'Wygładzanie Laplace\'a: wzór',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3, showFormula: true, smoothed: true }),
    narration:
      `Przeliczamy PO wygładzeniu (α=1, |V|=${VOCAB_ORDER.length}, mianownik = ${TOTAL_WORDS.P}+${VOCAB_ORDER.length}=17 dla obu klas): ` +
      `P(wspaniały|P) = 3/17 ≈ ${fmt3(laplaceLikelihood('wspaniały', 'P'))}, P(wspaniały|N) = 1/17 ≈ ` +
      `${fmt3(laplaceLikelihood('wspaniały', 'N'))} — JUŻ NIE ZERO, tylko małe. Analogicznie dla "nudny" i "film" — ` +
      'zobacz, jak pasek „prawie zero" wygląda teraz WYRAŹNIE inaczej niż wcześniejszy dokładny zero ' +
      '(przekreślony, czerwony): to jest właśnie różnica, do której służy flaga isZero w komponencie ProbabilityBar.',
    caption: 'Po wygładzeniu: już nie zero',
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3, showFormula: true, smoothed: true, showScores: true }),
    narration:
      `score(Pozytywna) = ${fmt3(PRIOR.P)} · ${fmt3(laplaceLikelihood('wspaniały', 'P'))} · ` +
      `${fmt3(laplaceLikelihood('nudny', 'P'))} · ${fmt3(laplaceLikelihood('film', 'P'))} ≈ ${LAPLACE_SCORE_4.P.toExponential(2)}. ` +
      `score(Negatywna) = ${fmt3(PRIOR.N)} · ${fmt3(laplaceLikelihood('wspaniały', 'N'))} · ` +
      `${fmt3(laplaceLikelihood('nudny', 'N'))} · ${fmt3(laplaceLikelihood('film', 'N'))} ≈ ${LAPLACE_SCORE_4.N.toExponential(2)}. ` +
      'Obie liczby są małe (mnożymy kilka ułamków), ale — kluczowe — ŻADNA nie jest dokładnie zerem, więc ' +
      'po raz pierwszy można je sensownie porównać.',
    caption: `score(P)≈${LAPLACE_SCORE_4.P.toExponential(2)}, score(N)≈${LAPLACE_SCORE_4.N.toExponential(2)}`,
  });

  steps.push({
    state: mkZeroState({ wordsRevealed: 3, showFormula: true, smoothed: true, showScores: true, showConclusion: true }),
    narration:
      `argmax → Negatywna wygrywa (${LAPLACE_SCORE_4.N.toExponential(2)} > ${LAPLACE_SCORE_4.P.toExponential(2)}), głównie ` +
      'dzięki "nudny" i lekkiej przewadze w "film". Wygładzanie Laplace\'a nie tylko „naprawiło błąd" — ono ' +
      'PRZYWRÓCIŁO klasyfikatorowi zdolność podjęcia jakiejkolwiek decyzji. Bez niego mieliśmy bezużyteczny ' +
      'remis 0=0; z nim mamy realne, oparte na dowodach porównanie.',
    caption: 'Wygładzanie przywraca decyzję',
  });

  // ─── Część B: niedomiar zmiennoprzecinkowy — INNY problem ───────────────
  steps.push({
    state: mkUnderflowState(0),
    narration:
      'UWAGA — zupełnie INNY problem, mimo że też dotyczy mnożenia prawdopodobieństw. Nasz przykład miał ' +
      'tylko 3 słowa. Prawdziwy dokument to zwykle dziesiątki lub setki słów. Nawet PO wygładzeniu ' +
      'Laplace\'a (żadne P(w|c) nie jest już dokładnie zerem), każde pojedyncze P(w|c) jest wciąż małe — ' +
      'zwykle rzędu 0.01–0.2. Co się stanie, gdy pomnożymy przez siebie kilkadziesiąt–kilkaset takich liczb?',
    caption: 'Inny problem: bardzo długi dokument',
  });

  steps.push({
    state: mkUnderflowState(1),
    narration:
      'Ilustracyjnie: weźmy 0.05 jako "typowe" P(w|c) i mnóżmy je przez siebie. Po 10 słowach iloczyn to już ' +
      'ok. 9.8×10⁻¹⁴ — bardzo mała liczba, ale komputer wciąż ją dokładnie reprezentuje. Po 50 słowach: ok. ' +
      '8.9×10⁻⁶⁶. Liczby maleją w oszałamiającym tempie, bo mnożenie ułamków < 1 składa się multiplikatywnie ' +
      '(a nie addytywnie).',
    caption: '10 słów → 10⁻¹⁴, 50 słów → 10⁻⁶⁶',
  });

  steps.push({
    state: mkUnderflowState(2),
    narration:
      'Po 150 słowach: ok. 7×10⁻¹⁹⁶. Po 200 słowach: ok. 6.2×10⁻²⁶¹. Standardowy typ liczby ' +
      'zmiennoprzecinkowej podwójnej precyzji (IEEE 754 double — ten sam co JavaScript number czy Python ' +
      'float) potrafi reprezentować liczby dodatnie mniej więcej do ok. 5×10⁻³²⁴ — więc na razie, tuż przed ' +
      'granicą, liczba WCIĄŻ się mieści, choć ze stopniowo malejącą precyzją.',
    caption: '200 słów → 10⁻²⁶¹, coraz bliżej granicy',
  });

  steps.push({
    state: mkUnderflowState(3),
    narration:
      'Ale po ok. 250 słowach: iloczyn wynosi w komputerze DOKŁADNIE 0.0 — nie dlatego, że jakiekolwiek ' +
      'P(w|c) było zerem (wszystkie są małe, ale ściśle dodatnie po wygładzeniu!), tylko dlatego, że ' +
      'matematyczny wynik (rzędu 10⁻³²⁵) jest MNIEJSZY niż najmniejsza liczba dodatnia, jaką w ogóle da się ' +
      'zapisać w tym formacie. To jest NIEDOMIAR ZMIENNOPRZECINKOWY (float underflow) — awaria REPREZENTACJI ' +
      'liczby w sprzęcie, zupełnie inna w naturze niż problem zerowego prawdopodobieństwa z poprzedniej części.',
    caption: '250 słów → niedomiar: 0.0 w komputerze',
  });

  steps.push({
    state: mkUnderflowState(4),
    narration:
      'Zestawmy oba problemy wprost, żeby nie dało się ich pomylić. Zerowe prawdopodobieństwo: przyczyna to ' +
      'brak słowa w treningu dla danej klasy; objaw to P(w|c) dokładnie 0, psujące iloczyn już przy 2–3 ' +
      'słowach; naprawa to wygładzanie Laplace\'a. Niedomiar zmiennoprzecinkowy: przyczyna to skończona ' +
      'precyzja/zakres liczb zmiennoprzecinkowych w komputerze; objaw to iloczyn wielu małych, ale ściśle ' +
      'dodatnich liczb, który matematycznie zbiega do zera dopiero przy odpowiednio DŁUGICH dokumentach, ' +
      'niezależnie od wygładzania; naprawa to praca w przestrzeni logarytmów.',
    caption: 'Dwa różne problemy — zestawienie',
  });

  steps.push({
    state: mkUnderflowState(5),
    narration:
      'Naprawa niedomiaru: zamiast mnożyć prawdopodobieństwa, SUMUJEMY ich logarytmy: ' +
      'log P(c|d) ∝ log P(c) + Σᵢ log P(wᵢ|c). Suma kilkuset umiarkowanie ujemnych liczb (np. log(0.05)≈−1.3) ' +
      'pozostaje w komfortowym zakresie (rzędu −100, −1000...) i nigdy nie „znika" tak, jak znika iloczyn. ' +
      'Logarytm jest funkcją ściśle rosnącą, więc klasa z NAJWIĘKSZĄ sumą logarytmów to dokładnie ta sama ' +
      'klasa, która miałaby największy (nieobliczalny wprost) iloczyn — do wyboru argmax nigdy nie trzeba ' +
      'wracać (eksponencjować) do postaci prawdopodobieństwa.',
    caption: 'Wzór: log P(c) + Σ log P(w|c)',
  });

  steps.push({
    state: mkUnderflowState(6),
    narration:
      'CZĘSTA POMYŁKA (i to dokładnie taka, którą łatwo zrobić): logarytmy NIE rozwiązują problemu ' +
      'zerowego prawdopodobieństwa! log(0) = −∞, więc jeśli jakieś P(w|c) nadal jest dokładnie zerem, suma ' +
      'logarytmów i tak „wybuchnie" do minus nieskończoności. Kolejność napraw MUSI być: najpierw ' +
      'wygładzanie Laplace\'a (gwarantuje brak dokładnych zer), DOPIERO POTEM logarytmowanie (chroni przed ' +
      'niedomiarem przy mnożeniu wielu małych, ale niezerowych liczb). To dwa różne narzędzia naprawiające ' +
      'dwie różne, niezależne awarie — nie jedno i to samo rozwiązanie.',
    caption: 'Logarytmy ≠ lekarstwo na zero!',
  });

  const logP = Math.log10(PRIOR.P) + TEST_WORDS_4.reduce((s, w) => s + Math.log10(laplaceLikelihood(w, 'P')), 0);
  const logN = Math.log10(PRIOR.N) + TEST_WORDS_4.reduce((s, w) => s + Math.log10(laplaceLikelihood(w, 'N')), 0);
  steps.push({
    state: mkUnderflowState(7),
    narration:
      `Sprawdźmy na naszym (wygładzonym) przykładzie 3-słowowym: log₁₀ score(Pozytywna) ≈ ${logP.toFixed(3)}. ` +
      `log₁₀ score(Negatywna) ≈ ${logN.toFixed(3)}. Ponieważ ${logN.toFixed(3)} > ${logP.toFixed(3)} (mniej ujemna = ` +
      `większa), Negatywna WYGRYWA — dokładnie ten sam wynik co przy bezpośrednim mnożeniu ułamków ` +
      `(${LAPLACE_SCORE_4.N.toExponential(2)} > ${LAPLACE_SCORE_4.P.toExponential(2)}), ale policzony metodą, która nie ` +
      'zawiedzie nawet przy setkach słów.',
    caption: 'log-score(N) > log-score(P) → Negatywna',
  });

  steps.push({
    state: mkUnderflowState(8),
    narration:
      'Podsumowanie całego scenariusza: surowe MLE może dać dokładne zera (problem zerowego ' +
      'prawdopodobieństwa) → naprawia to wygładzanie Laplace\'a → ale przy realistycznie długich ' +
      'dokumentach mnożenie nawet wygładzonych, małych prawdopodobieństw prowadzi do niedomiaru ' +
      'zmiennoprzecinkowego → naprawia to praca w przestrzeni logarytmów (suma zamiast iloczynu). Dwa różne ' +
      'problemy, w dwóch różnych momentach potoku obliczeń, z dwoma różnymi rozwiązaniami — i właśnie to ' +
      'rozróżnienie jest tym, co najczęściej się myli.',
    caption: 'Podsumowanie: dwa problemy, dwie naprawy',
  });

  return steps;
}

function renderZeroWord(x: number, word: string, revealed: boolean, smoothed: boolean): React.ReactNode {
  if (!revealed) return null;
  const pRaw = rawLikelihood(word, 'P');
  const nRaw = rawLikelihood(word, 'N');
  const pVal = smoothed ? laplaceLikelihood(word, 'P') : pRaw;
  const nVal = smoothed ? laplaceLikelihood(word, 'N') : nRaw;
  return (
    <g>
      <text x={x} y={62} fontSize={11.5} fontWeight="bold" fill="#0f172a">&quot;{word}&quot;</text>
      <ProbabilityBar x={x} y={72} width={130} label="P(·|Pozytywna)" value={pVal} color={CLASS_COLOR.P} isZero={!smoothed && pRaw === 0} />
      <ProbabilityBar x={x} y={112} width={130} label="P(·|Negatywna)" value={nVal} color={CLASS_COLOR.N} isZero={!smoothed && nRaw === 0} />
    </g>
  );
}

function renderZeroSection(state: Part4State): React.ReactNode {
  const maxScore = Math.max(
    state.smoothed ? LAPLACE_SCORE_4.P : 0.001,
    state.smoothed ? LAPLACE_SCORE_4.N : 0.001,
  );
  const scoreP = state.smoothed ? LAPLACE_SCORE_4.P : RAW_SCORE_4.P;
  const scoreN = state.smoothed ? LAPLACE_SCORE_4.N : RAW_SCORE_4.N;
  return (
    <>
      <text x={350} y={36} textAnchor="middle" fontSize={12} fontFamily="monospace" fill="#334155">
        d = &quot;{TEST_WORDS_4.join(' ')}&quot;{state.smoothed ? '  (po wygładzeniu Laplace\'a)' : '  (surowe MLE, bez wygładzania)'}
      </text>

      {renderZeroWord(30, TEST_WORDS_4[0], state.wordsRevealed >= 1, state.smoothed)}
      {renderZeroWord(260, TEST_WORDS_4[1], state.wordsRevealed >= 2, state.smoothed)}
      {renderZeroWord(490, TEST_WORDS_4[2], state.wordsRevealed >= 3, state.smoothed)}

      {state.showFormula && (
        <g>
          <rect x={30} y={158} width={640} height={30} rx={5} fill="#eff6ff" stroke="#93c5fd" />
          <text x={40} y={177} fontSize={11} fontFamily="monospace" fill="#1e40af">
            Laplace: P(w|c) = (count(w,c) + 1) / (n_c + |V|), |V| = {VOCAB_ORDER.length}
          </text>
        </g>
      )}

      {state.showScores && (
        <g>
          <ScoreBar x={60} y={225} width={190} label="score(Pozytywna)" value={scoreP} maxValue={maxScore} color={CLASS_COLOR.P} isZero={scoreP === 0} highlight={state.showConclusion && scoreP > scoreN} />
          <ScoreBar x={400} y={225} width={190} label="score(Negatywna)" value={scoreN} maxValue={maxScore} color={CLASS_COLOR.N} isZero={scoreN === 0} highlight={state.showConclusion && scoreN > scoreP} />
        </g>
      )}

      {state.showConclusion && (
        <g>
          {scoreP === 0 && scoreN === 0 ? (
            <>
              <rect x={175} y={270} width={350} height={40} rx={6} fill="#fee2e2" stroke="#dc2626" />
              <text x={350} y={288} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#991b1b">
                REMIS 0 = 0 — argmax nierozstrzygalny!
              </text>
              <text x={350} y={303} textAnchor="middle" fontSize={10} fill="#991b1b">
                Klasyfikator nie ma żadnej podstawy do wyboru między klasami.
              </text>
            </>
          ) : (
            <>
              <rect x={175} y={270} width={350} height={30} rx={6} fill="#dcfce7" stroke="#16a34a" />
              <text x={350} y={290} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#166534">
                argmax → {scoreN > scoreP ? 'Negatywna' : 'Pozytywna'} (decyzja przywrócona)
              </text>
            </>
          )}
        </g>
      )}

      <Legend
        x={30} y={330}
        items={[
          { color: CLASS_COLOR.P, label: 'Klasa Pozytywna' },
          { color: CLASS_COLOR.N, label: 'Klasa Negatywna' },
          { color: '#ef4444', label: 'Dokładnie zero (isZero)' },
        ]}
      />
    </>
  );
}

function renderUnderflowSection(state: Part4State): React.ReactNode {
  const step = state.underflowStep;

  if (step === 0) {
    return (
      <g>
        <rect x={80} y={130} width={540} height={130} rx={8} fill="#f8fafc" stroke="#cbd5e1" />
        <text x={350} y={165} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
          A co z DŁUGIM dokumentem?
        </text>
        <text x={350} y={195} textAnchor="middle" fontSize={11} fill="#334155">
          Realny dokument: dziesiątki–setki słów, każde P(w|c) ≈ 0.01–0.2.
        </text>
        <text x={350} y={218} textAnchor="middle" fontSize={11} fill="#334155">
          Nawet gdy ŻADNE z nich nie jest zerem (dzięki Laplace) —
        </text>
        <text x={350} y={241} textAnchor="middle" fontSize={11} fill="#334155">
          co się stanie, gdy pomnożymy przez siebie setki takich liczb?
        </text>
      </g>
    );
  }

  if (step <= 3) {
    const rows = step === 1 ? UNDERFLOW_CHECKPOINTS.slice(0, 2)
      : step === 2 ? UNDERFLOW_CHECKPOINTS.slice(0, 5)
      : UNDERFLOW_CHECKPOINTS;
    return (
      <g>
        <text x={350} y={55} textAnchor="middle" fontSize={11.5} fill="#334155">
          Iloczyn n niezależnych czynników ≈0.05 (typowa wartość P(w|c) po wygładzeniu):
        </text>
        <text x={90} y={82} fontSize={11} fontWeight="bold" fill="#334155">liczba słów (n)</text>
        <text x={280} y={82} fontSize={11} fontWeight="bold" fill="#334155">iloczyn ≈ 0.05ⁿ</text>
        <text x={470} y={82} fontSize={11} fontWeight="bold" fill="#334155">reprezentowalne w double?</text>
        <line x1={80} y1={90} x2={640} y2={90} stroke="#cbd5e1" />
        {rows.map((row, i) => {
          const y = 112 + i * 30;
          const isUnderflow = row.product === 0;
          return (
            <g key={row.n}>
              <rect x={80} y={y - 18} width={560} height={24} rx={4} fill={isUnderflow ? '#fee2e2' : 'transparent'} />
              <text x={90} y={y} fontSize={11} fontFamily="monospace" fill="#0f172a">{row.n}</text>
              <text x={280} y={y} fontSize={11} fontFamily="monospace" fill={isUnderflow ? '#b91c1c' : '#0f172a'} fontWeight={isUnderflow ? 'bold' : 'normal'}>
                {isUnderflow ? '0.0  (!)' : row.product.toExponential(2)}
              </text>
              <text x={470} y={y} fontSize={11} fontWeight={isUnderflow ? 'bold' : 'normal'} fill={isUnderflow ? '#b91c1c' : '#16a34a'}>
                {isUnderflow ? 'NIE — niedomiar' : 'tak'}
              </text>
            </g>
          );
        })}
        <text x={350} y={112 + rows.length * 30 + 14} textAnchor="middle" fontSize={10} fill="#64748b">
          (double: min. dodatnia liczba reprezentowalna ≈ 5×10⁻³²⁴)
        </text>
      </g>
    );
  }

  if (step === 4) {
    return (
      <g>
        <text x={350} y={50} textAnchor="middle" fontSize={12.5} fontWeight="bold" fill="#0f172a">
          Dwa różne problemy — zestawienie
        </text>
        <line x1={350} y1={62} x2={350} y2={330} stroke="#cbd5e1" />
        <line x1={60} y1={78} x2={640} y2={78} stroke="#cbd5e1" />

        <text x={200} y={72} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#b91c1c">Zero prawdopodobieństwa</text>
        <text x={500} y={72} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#1e40af">Niedomiar zmiennoprzecinkowy</text>

        {[
          ['PRZYCZYNA:', 'słowo nigdy nie wystąpiło', 'w treningu dla danej klasy'],
          ['OBJAW:', 'P(w|c) = 0 dokładnie,', 'psuje iloczyn przy 2–3 słowach'],
          ['NAPRAWA:', 'wygładzanie Laplace\'a', '(add-one / add-α)'],
        ].map((rowL, i) => (
          <g key={i}>
            <text x={70} y={100 + i * 78} fontSize={10.5} fontWeight="bold" fill="#7f1d1d">{rowL[0]}</text>
            <text x={70} y={116 + i * 78} fontSize={10.5} fill="#334155">{rowL[1]}</text>
            <text x={70} y={132 + i * 78} fontSize={10.5} fill="#334155">{rowL[2]}</text>
          </g>
        ))}
        {[
          ['PRZYCZYNA:', 'skończona precyzja/zakres', 'liczb zmiennoprzecinkowych'],
          ['OBJAW:', 'iloczyn WIELU małych, ale', 'niezerowych liczb → 0.0 (dł. dok.)'],
          ['NAPRAWA:', 'przestrzeń logarytmów:', 'suma zamiast iloczynu'],
        ].map((rowR, i) => (
          <g key={i}>
            <text x={370} y={100 + i * 78} fontSize={10.5} fontWeight="bold" fill="#1e3a8a">{rowR[0]}</text>
            <text x={370} y={116 + i * 78} fontSize={10.5} fill="#334155">{rowR[1]}</text>
            <text x={370} y={132 + i * 78} fontSize={10.5} fill="#334155">{rowR[2]}</text>
          </g>
        ))}
      </g>
    );
  }

  if (step === 5) {
    return (
      <g>
        <rect x={70} y={110} width={560} height={140} rx={8} fill="#eff6ff" stroke="#93c5fd" />
        <text x={350} y={145} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#1e3a8a">
          Zamiast mnożyć — sumujemy logarytmy
        </text>
        <text x={350} y={175} textAnchor="middle" fontSize={13} fontFamily="monospace" fill="#0f172a">
          log P(c|d) ∝ log P(c) + Σᵢ log P(wᵢ|c)
        </text>
        <text x={350} y={205} textAnchor="middle" fontSize={11} fill="#334155">
          suma umiarkowanie ujemnych liczb (np. log(0.05)≈−1.3) nigdy nie „znika"
        </text>
        <text x={350} y={225} textAnchor="middle" fontSize={11} fill="#334155">
          argmax po sumach = argmax po iloczynach (log jest rosnący) — bez eksponencjowania
        </text>
      </g>
    );
  }

  if (step === 6) {
    return (
      <g>
        <rect x={60} y={100} width={580} height={160} rx={8} fill="#fffbeb" stroke="#f59e0b" strokeWidth={2} />
        <text x={350} y={130} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#92400e">
          ⚠ CZĘSTA POMYŁKA
        </text>
        <text x={350} y={158} textAnchor="middle" fontSize={11.5} fill="#78350f">
          Logarytmy NIE rozwiązują problemu zerowego prawdopodobieństwa!
        </text>
        <text x={350} y={180} textAnchor="middle" fontSize={11.5} fontFamily="monospace" fill="#78350f">
          log(0) = −∞  (suma nadal „wybucha")
        </text>
        <text x={350} y={208} textAnchor="middle" fontSize={11} fill="#78350f">
          Poprawna kolejność: 1) Laplace (usuwa zera)  →  2) log (chroni przed niedomiarem)
        </text>
        <text x={350} y={230} textAnchor="middle" fontSize={11} fill="#78350f">
          Dwa różne narzędzia dla dwóch różnych awarii — nie jedno i to samo.
        </text>
        <text x={350} y={250} textAnchor="middle" fontSize={10} fontStyle="italic" fill="#92400e">
          (klasyczna pomyłka: „log naprawia zero" — nie, log naprawia niedomiar PO tym, jak Laplace naprawił zero)
        </text>
      </g>
    );
  }

  if (step === 7) {
    const logP = Math.log10(PRIOR.P) + TEST_WORDS_4.reduce((s, w) => s + Math.log10(laplaceLikelihood(w, 'P')), 0);
    const logN = Math.log10(PRIOR.N) + TEST_WORDS_4.reduce((s, w) => s + Math.log10(laplaceLikelihood(w, 'N')), 0);
    // Skala paska: mniej ujemna suma logarytmów (bliżej zera) = dłuższy pasek.
    const lo = Math.min(logP, logN) - 0.25;
    const hi = Math.max(logP, logN) + 0.05;
    const barLen = (v: number) => Math.max(6, ((v - lo) / (hi - lo)) * 200);
    return (
      <g>
        <text x={350} y={45} textAnchor="middle" fontSize={12.5} fontWeight="bold" fill="#0f172a">
          Przeliczenie w logarytmach: d = &quot;{TEST_WORDS_4.join(' ')}&quot;
        </text>

        <text x={80} y={78} fontSize={11} fill="#334155">log₁₀ score(Pozytywna)</text>
        <rect x={80} y={84} width={200} height={18} rx={3} fill="#f1f5f9" stroke="#cbd5e1" />
        <rect x={80} y={84} width={barLen(logP)} height={18} rx={3} fill={CLASS_COLOR.P} />
        <text x={290} y={97} fontSize={11} fontFamily="monospace" fill="#0f172a">= {logP.toFixed(3)}</text>

        <text x={80} y={128} fontSize={11} fill="#334155">log₁₀ score(Negatywna)</text>
        <rect x={80} y={134} width={200} height={18} rx={3} fill="#f1f5f9" stroke="#cbd5e1" />
        <rect x={80} y={134} width={barLen(logN)} height={18} rx={3} fill={CLASS_COLOR.N} stroke={logN > logP ? '#1d4ed8' : undefined} strokeWidth={logN > logP ? 2 : 0} />
        <text x={290} y={147} fontSize={11} fontFamily="monospace" fill="#0f172a">= {logN.toFixed(3)}</text>

        <rect x={175} y={175} width={350} height={30} rx={6} fill="#dcfce7" stroke="#16a34a" />
        <text x={350} y={195} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#166534">
          {logN.toFixed(3)} &gt; {logP.toFixed(3)} → Negatywna (ten sam wynik!)
        </text>
        <text x={350} y={220} textAnchor="middle" fontSize={10.5} fill="#64748b">
          Identyczna decyzja co przy bezpośrednim mnożeniu — ale bez ryzyka niedomiaru.
        </text>
      </g>
    );
  }

  // step === 8: podsumowanie
  return (
    <g>
      <text x={350} y={50} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">
        Podsumowanie: dwa problemy, dwie naprawy
      </text>
      {[
        '1. Surowe MLE może dać P(w|c) = 0 dokładnie  →  problem zerowego prawdopodobieństwa',
        '2. Naprawa: wygładzanie Laplace\'a (add-one) — gwarantuje brak dokładnych zer',
        '3. Realny (długi) dokument: mnożenie wielu małych P(w|c)  →  niedomiar zmiennoprzecinkowy',
        '4. Naprawa: praca w przestrzeni logarytmów — suma zamiast iloczynu, porównanie sum',
      ].map((line, i) => (
        <text key={i} x={80} y={100 + i * 40} fontSize={12} fill="#334155">{line}</text>
      ))}
      <rect x={80} y={270} width={540} height={2} fill="#cbd5e1" />
      <text x={350} y={300} textAnchor="middle" fontSize={11.5} fontStyle="italic" fill="#475569">
        Dwa różne momenty w potoku obliczeń, dwie różne awarie, dwa różne lekarstwa.
      </text>
    </g>
  );
}

function renderZeroUnderflow(state: Part4State): React.ReactNode {
  return (
    <>
      <text x={350} y={18} textAnchor="middle" fontSize={13.5} fontWeight="bold" fill="#0f172a">
        Zero prawdopodobieństwa vs niedomiar zmiennoprzecinkowy
      </text>
      {state.section === 'zero' ? renderZeroSection(state) : renderUnderflowSection(state)}
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Naiwny Klasyfikator Bayesowski (Naive Bayes, NB) to prosty, probabilistyczny (generatywny) model do
      klasyfikacji — najczęściej tekstu (spam/nie-spam, pozytywna/negatywna recenzja, temat dokumentu).
      Uczy się z małego, oznaczonego korpusu przez zwykłe ZLICZANIE częstości słów w każdej klasie, a do
      klasyfikacji nowego dokumentu stosuje regułę Bayesa + naiwne (uproszczające) założenie o niezależności
      słów. To temat, który rozpada się na kilka odrębnych, ale mocno powiązanych ze sobą pojęć — każde z
      nich ma swój scenariusz obok.
    </p>

    <h3>1. Reguła Bayesa</h3>
    <p>
      Fundament wszystkiego: <Tex math="P(c \mid d) = \dfrac{P(d \mid c)\,P(c)}{P(d)}" />, gdzie{' '}
      <Tex math="P(c\mid d)" /> to <strong>posterior</strong> (czego szukamy: prawdopodobieństwo klasy PO
      zobaczeniu danych), <Tex math="P(d\mid c)" /> to <strong>likelihood</strong> (jak często ta klasa
      generuje takie dane — łatwe do oszacowania z przykładów danej klasy), <Tex math="P(c)" /> to{' '}
      <strong>prior</strong> (jak często klasa w ogóle występuje, zanim zobaczymy dane), a{' '}
      <Tex math="P(d)" /> to <strong>evidence</strong> — prawdopodobieństwo całkowite danych, wg{' '}
      <Tex math="P(d) = \sum_c P(d\mid c)P(c)" />. Sens reguły: zamienia pytanie, na które nie potrafimy
      odpowiedzieć wprost (posterior), w iloczyn dwóch wielkości, które ZMIERZYĆ potrafimy (likelihood, prior).
    </p>

    <h3>2. Naiwne założenie niezależności cech</h3>
    <p>
      Gdy dane <Tex math="d" /> to sekwencja cech (np. słów <Tex math="w_1,\dots,w_n" />), likelihood{' '}
      <Tex math="P(d\mid c)" /> to prawdopodobieństwo WSPÓLNE całej sekwencji — w praktyce nieoszacowalne
      wprost (za mało danych treningowych zawierających dokładnie tę kombinację). Naiwny Bayes zakłada
      (uproszczająco, stąd nazwa) <strong>warunkową niezależność cech</strong> pod warunkiem klasy:
    </p>
    <Tex math="P(d \mid c) = P(w_1,\dots,w_n \mid c) \approx \prod_{i=1}^{n} P(w_i \mid c)" block />
    <p>
      Założenie jest jawnie fałszywe (słowa jak „nie" i „dobry" wyraźnie NIE są niezależne — razem odwracają
      sens), ale mimo to model w praktyce często działa zaskakująco dobrze, bo do wyboru argmax nie zawsze
      potrzeba idealnie skalibrowanych prawdopodobieństw — wystarczy poprawna kolejność między klasami.
    </p>

    <h3>3. Hipoteza MAP</h3>
    <p>
      Klasyfikacja = wybór klasy maksymalizującej posterior (<em>maximum a posteriori</em>):
    </p>
    <Tex math="c^{*} = \operatorname*{argmax}_{c} P(c\mid d) = \operatorname*{argmax}_{c} \frac{P(d\mid c)\,P(c)}{P(d)}" block />
    <p>
      Ponieważ <Tex math="P(d)" /> jest identyczne dla każdej porównywanej klasy (to ten sam dokument), można
      je pominąć bez wpływu na to, która klasa wygrywa:
    </p>
    <Tex math="c^{*} = \operatorname*{argmax}_{c}\; P(c) \prod_{i=1}^{n} P(w_i \mid c)" block />

    <h3>4. Algorytm uczenia i algorytm klasyfikacji NB</h3>
    <p>
      To dwie odrębne fazy. <strong>Uczenie</strong> (jeden przebieg po korpusie, zliczanie, BEZ żadnej
      iteracyjnej optymalizacji): zbuduj słownik <Tex math="V" /> ze wszystkich słów korpusu; dla każdej
      klasy <Tex math="c" /> policz <Tex math="P(c) = |D_c| / |D|" /> oraz{' '}
      <Tex math="P(w\mid c) = \operatorname{count}(w, D_c) / n_c" /> (MLE), gdzie <Tex math="n_c" /> to
      łączna liczba słów w dokumentach klasy <Tex math="c" />. <strong>Klasyfikacja</strong> (dla NOWEGO,
      niewidzianego dokumentu): dla każdej klasy policz{' '}
      <Tex math="\text{score}(c) = P(c)\prod_{w\in d\cap V} P(w\mid c)" /> i zwróć klasę o największym wyniku.
    </p>

    <h3>5. Problem zerowego prawdopodobieństwa i wygładzanie Laplace&#39;a</h3>
    <p>
      Jeśli słowo z nowego dokumentu nigdy nie wystąpiło w treningu dla danej klasy, MLE daje{' '}
      <Tex math="P(w\mid c) = 0" /> DOKŁADNIE — a ponieważ NB MNOŻY prawdopodobieństwa, jeden taki czynnik
      zeruje CAŁY iloczyn, niezależnie od tego, jak silne są pozostałe dowody. Naprawa: wygładzanie
      Laplace&#39;a (add-one, uogólnione do add-<Tex math="\alpha" />) — dodajemy fikcyjną obserwację do
      każdego licznika:
    </p>
    <Tex math="P(w\mid c) = \dfrac{\operatorname{count}(w,c) + \alpha}{n_c + \alpha\,|V|}" block />
    <p>
      Mianownik rośnie o <Tex math="\alpha|V|" />, żeby rozkład nadal sumował się do 1. Efekt: żadne{' '}
      <Tex math="P(w\mid c)" /> nie jest już nigdy dokładnie zerem, a dobrze zaobserwowane słowa (z dużym
      licznikiem) są tym wygładzaniem zaburzone tylko nieznacznie.
    </p>

    <h3>6. Niedomiar zmiennoprzecinkowy — INNY problem</h3>
    <p>
      To jest błąd, który bardzo łatwo pomylić z powyższym — ale to zupełnie inna awaria, w innym miejscu i
      z innej przyczyny. Nawet gdy WSZYSTKIE <Tex math="P(w\mid c)" /> są ściśle dodatnie (po wygładzeniu),
      realny dokument ma dziesiątki-setki słów. Mnożenie tylu małych ułamków (rzędu 0.01–0.2 każdy) daje
      wynik, który matematycznie jest niezerowy, ale ASTRONOMICZNIE mały — na tyle mały, że przy typie
      zmiennoprzecinkowym podwójnej precyzji (zakres dodatnich wartości mniej więcej do{' '}
      <Tex math="5\times 10^{-324}" />) po prostu przestaje się mieścić i zostaje zaokrąglony do dokładnego{' '}
      <Tex math="0.0" /> w pamięci komputera. Naprawa: pracować w przestrzeni logarytmów — zamienić iloczyn
      na sumę:
    </p>
    <Tex math="\log P(c\mid d) \;\propto\; \log P(c) + \sum_{i=1}^{n} \log P(w_i \mid c)" block />
    <p>
      Suma nawet tysięcy umiarkowanie ujemnych liczb pozostaje w komfortowym zakresie reprezentowalnym przez
      typ zmiennoprzecinkowy, więc nigdy nie „znika". Ponieważ logarytm jest funkcją ściśle rosnącą,{' '}
      <Tex math="\operatorname{argmax}" /> po sumach logarytmów wskazuje DOKŁADNIE tę samą klasę, co{' '}
      <Tex math="\operatorname{argmax}" /> po oryginalnych iloczynach — nigdy nie trzeba wracać
      (eksponencjować) do postaci prawdopodobieństwa, żeby podjąć decyzję.
    </p>

    <h4>Zestawienie: dwa różne problemy</h4>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92em', marginTop: 8, marginBottom: 12 }}>
      <thead>
        <tr style={{ borderBottom: '2px solid #cbd5e1' }}>
          <th style={{ textAlign: 'left', padding: '4px 8px' }}></th>
          <th style={{ textAlign: 'left', padding: '4px 8px', color: '#b91c1c' }}>Zero prawdopodobieństwa</th>
          <th style={{ textAlign: 'left', padding: '4px 8px', color: '#1e40af' }}>Niedomiar zmiennoprzecinkowy</th>
        </tr>
      </thead>
      <tbody>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '4px 8px', fontWeight: 'bold' }}>Przyczyna</td>
          <td style={{ padding: '4px 8px' }}>słowo nigdy nie wystąpiło w treningu dla danej klasy</td>
          <td style={{ padding: '4px 8px' }}>skończona precyzja/zakres reprezentacji liczb zmiennoprzecinkowych</td>
        </tr>
        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
          <td style={{ padding: '4px 8px', fontWeight: 'bold' }}>Objaw</td>
          <td style={{ padding: '4px 8px' }}>P(w|c) = 0 dokładnie; psuje iloczyn już przy 2–3 słowach</td>
          <td style={{ padding: '4px 8px' }}>iloczyn wielu małych, ale niezerowych P(w|c) → 0.0 dopiero przy długich dokumentach</td>
        </tr>
        <tr>
          <td style={{ padding: '4px 8px', fontWeight: 'bold' }}>Naprawa</td>
          <td style={{ padding: '4px 8px' }}>wygładzanie Laplace&#39;a (add-one / add-α)</td>
          <td style={{ padding: '4px 8px' }}>przestrzeń logarytmów (suma zamiast iloczynu)</td>
        </tr>
      </tbody>
    </table>

    <h3>Częsta pomyłka do skorygowania</h3>
    <p>
      Logarytmy NIE rozwiązują problemu zerowego prawdopodobieństwa — <Tex math="\log(0) = -\infty" />, więc
      dokładne zero nadal „wybucha" po zlogarytmowaniu, tylko w innej postaci (nieskończoność zamiast zera).
      Kolejność napraw jest ważna i jednokierunkowa: najpierw wygładzanie Laplace&#39;a (gwarantuje brak
      dokładnych zer), DOPIERO POTEM logarytmowanie (chroni przed niedomiarem przy mnożeniu wielu małych,
      ale już niezerowych liczb). To dwa niezależne narzędzia naprawiające dwie niezależne awarie na dwóch
      różnych etapach obliczeń — a nie jedno rozwiązanie na oba problemy naraz.
    </p>

    <h3>Złożoność</h3>
    <ul>
      <li>
        Uczenie: <Tex math="O(|D| \cdot \bar{L})" /> — jeden przebieg po korpusie (<Tex math="|D|" />{' '}
        dokumentów, <Tex math="\bar L" /> średnia długość dokumentu); tylko zliczanie, bez optymalizacji
        iteracyjnej.
      </li>
      <li>
        Klasyfikacja nowego dokumentu: <Tex math="O(|C| \cdot |d|)" /> — dla każdej z <Tex math="|C|" />{' '}
        klas jedno przejście po słowach dokumentu <Tex math="d" /> i odczyt gotowych tabel P(c), P(w|c).
      </li>
    </ul>

    <h3>Gwarancje i ograniczenia</h3>
    <p>
      NB nie gwarantuje dokładnych (dobrze skalibrowanych) prawdopodobieństw posteriori — założenie
      niezależności cech jest w praktyce naruszone, więc wyliczone P(c|d) bywają przesadnie „pewne" (bliskie
      0 lub 1). Mimo to sama DECYZJA (argmax) często pozostaje trafna, dopóki naruszenie założenia
      niezależności wpływa na obie klasy w podobny sposób — dlatego NB jest zaskakująco skutecznym,
      szybkim i prostym baseline'em do klasyfikacji tekstu, mimo swojej „naiwności".
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '08',
    slug: '08-naive-bayes',
    title: "Naiwny klasyfikator bayesowski: od reguły Bayesa do wygładzania Laplace'a",
    category: 'uczenie-klasyczne',
    summary:
      'Reguła Bayesa na przykładzie diagnostycznym → niezależność cech i hipoteza MAP → algorytm uczenia ' +
      'NB (zliczanie) → problem zerowego prawdopodobieństwa i wygładzanie Laplace\'a, jawnie odróżnione od ' +
      'niedomiaru zmiennoprzecinkowego.',
  },

  theory,

  scenarios: [
    {
      id: 'regula-bayesa',
      title: '1. Reguła Bayesa',
      description: 'Przykład diagnostyczny (test na rzadką chorobę) buduje intuicję dla P(c|d) = P(d|c)P(c)/P(d).',
      build: buildBayesRuleSteps,
      render: (state: BayesRuleState) => renderBayesRule(state),
    },
    {
      id: 'niezaleznosc-map',
      title: '2. Niezależność cech i hipoteza MAP',
      description:
        'Klasyfikacja dokumentu tekstowego: naiwne założenie niezależności słów, hipoteza MAP i dlaczego ' +
        'można pominąć P(d).',
      build: buildMapSteps,
      render: (state: MapState) => renderMap(state),
    },
    {
      id: 'algorytm-uczenia',
      title: '3. Algorytm uczenia NB',
      description: 'Skąd biorą się P(c) i P(w|c): zliczanie częstości słowo po słowie, dokument po dokumencie.',
      build: buildLearningSteps,
      render: (state: LearnState) => renderLearning(state),
    },
    {
      id: 'zero-vs-niedomiar',
      title: '4. Zero prawdopodobieństwa vs niedomiar zmiennoprzecinkowy',
      description:
        'Dwa różne problemy, dwie różne naprawy: wygładzanie Laplace\'a (zero) i przestrzeń logarytmów ' +
        '(niedomiar) — jawnie skorygowana pomyłka.',
      build: buildZeroUnderflowSteps,
      render: (state: Part4State) => renderZeroUnderflow(state),
    },
  ],
};

export default module;

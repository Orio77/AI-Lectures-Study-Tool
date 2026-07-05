import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { StateBadge } from '../../sim/primitives/StateBadge';
import { Legend } from '../../sim/primitives/Legend';
import { AttentionMatrixCell } from '../../sim/primitives/AttentionMatrixCell';

// ─────────────────────────────────────────────────────────────────────────────
// WSPÓLNY PRZYKŁAD dla wszystkich trzech scenariuszy: zdanie 4 tokenów
//   "Kot"  "pije"  "mleko"  "."
// Sc. 1 (attention): dekoder generuje słowo i "ogląda się" na 3 stany enkodera
//   (Kot / pije / mleko) przez jeden wektor zapytania.
// Sc. 2 (self-attention): te same 4 tokeny liczą Q/K/V z WŁASNYCH embeddingów
//   i każdy token uwzględnia każdy inny (macierz 4x4).
// Sc. 3 (multi-head): dwie niezależne głowy liczą swoje macierze 4x4 na tym
//   samym zdaniu, każda wyłapuje inny typ zależności, wyniki są sklejane.
// ─────────────────────────────────────────────────────────────────────────────

const TOKENS = ['Kot', 'pije', 'mleko', '.'];

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — Attention: jedno zapytanie nad zbiorem klucz/wartość
// ═════════════════════════════════════════════════════════════════════════

interface AttnBasicState {
  phase: 'setup' | 'scores' | 'scale' | 'softmax' | 'weighted-sum' | 'output';
  scoresRaw: number[];     // surowe iloczyny skalarne Q·K_i
  scoresScaled: number[];  // po podzieleniu przez sqrt(d_k)
  weights: number[];       // po softmax, sumują się do 1
  showContext: boolean;
}

const KEY_LABELS = ['Kot', 'pije', 'mleko'];
// Iloczyny skalarne Q·K dla ilustracji — "pije" jest najbliżej semantycznie
// zapytaniu dekodera (generujemy dopełnienie czasownika "pije"), więc dostaje
// najwyższy surowy wynik.
const RAW_SCORES = [2.0, 4.8, 3.2];
const D_K = 16; // wymiar wektora klucza użyty do skalowania w tym przykładzie
const SCALED_SCORES = RAW_SCORES.map((s) => s / Math.sqrt(D_K));

function softmax(xs: number[]): number[] {
  const m = Math.max(...xs);
  const exps = xs.map((x) => Math.exp(x - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}
const SOFTMAX_WEIGHTS = softmax(SCALED_SCORES);

function buildAttentionBasicSteps(): Step<AttnBasicState>[] {
  return [
    {
      state: {
        phase: 'setup',
        scoresRaw: [0, 0, 0],
        scoresScaled: [0, 0, 0],
        weights: [0, 0, 0],
        showContext: false,
      },
      narration:
        'Mamy jeden wektor zapytania Q (np. stan dekodera generującego kolejne słowo) oraz trzy pary ' +
        'klucz/wartość K/V — po jednej na każdy token enkodera: „Kot", „pije", „mleko". Klucz K_i służy ' +
        'do oceny „jak istotny jest token i dla tego zapytania", a wartość V_i to informacja, którą ' +
        'faktycznie przekażemy dalej, jeśli token i okaże się istotny. To rozdzielenie (klucz do oceny, ' +
        'wartość do przekazania) jest sednem mechanizmu uwagi.',
      caption: 'Q, K, V — start',
    },
    {
      state: {
        phase: 'scores',
        scoresRaw: RAW_SCORES,
        scoresScaled: [0, 0, 0],
        weights: [0, 0, 0],
        showContext: false,
      },
      narration:
        'Liczymy surowe wyniki dopasowania: iloczyn skalarny Q·K_i dla każdego tokenu. Iloczyn skalarny ' +
        'jest duży, gdy wektory Q i K_i „wskazują w podobnym kierunku" w przestrzeni ukrytej — czyli gdy ' +
        'token i niesie informację zgodną z tym, czego szuka zapytanie. Token „pije" dostaje najwyższy ' +
        'wynik (4.8), bo zapytanie dekodera koduje „czego potrzebuję, by dokończyć czasownik".',
      caption: 'Q·Kᵢ',
    },
    {
      state: {
        phase: 'scale',
        scoresRaw: RAW_SCORES,
        scoresScaled: SCALED_SCORES,
        weights: [0, 0, 0],
        showContext: false,
      },
      narration:
        'Surowe wyniki dzielimy przez √d_k (pierwiastek z wymiaru wektora klucza). Bez tego skalowania, ' +
        'przy dużym d_k iloczyny skalarne rosną do dużych wartości, softmax w kolejnym kroku staje się ' +
        'bardzo „ostry" (prawie one-hot), a jego gradient prawie zanika — sieć przestaje się uczyć, które ' +
        'wagi poprawiać. Skalowanie utrzymuje wyniki w rozsądnym zakresie przed softmaxem.',
      caption: 'skalowanie /√d_k',
    },
    {
      state: {
        phase: 'softmax',
        scoresRaw: RAW_SCORES,
        scoresScaled: SCALED_SCORES,
        weights: SOFTMAX_WEIGHTS,
        showContext: false,
      },
      narration:
        'Softmax zamienia przeskalowane wyniki na wagi uwagi, które są nieujemne i sumują się do 1 — ' +
        'można je czytać jako rozkład prawdopodobieństwa „ile uwagi poświęcić każdemu tokenowi". To jest ' +
        'właśnie ten wiersz heatmapy: im ciemniejsza komórka, tym token silniej wpływa na wynik. „pije" ' +
        'dostaje zdecydowanie największą wagę, „Kot" i „mleko" znacznie mniejsze, ale wciąż niezerowe.',
      caption: 'softmax → wagi',
    },
    {
      state: {
        phase: 'weighted-sum',
        scoresRaw: RAW_SCORES,
        scoresScaled: SCALED_SCORES,
        weights: SOFTMAX_WEIGHTS,
        showContext: true,
      },
      narration:
        'Wektor kontekstu (wyjście uwagi) to ważona suma wartości: każda wartość V_i jest mnożona przez ' +
        'swoją wagę uwagi i wszystkie takie iloczyny są sumowane. Token o wadze 0.7 wnosi do wyniku prawie ' +
        'całą swoją wartość V, token o wadze 0.05 wnosi tylko niewielki „ślad" swojej wartości — model nie ' +
        'wybiera jednego tokenu na sztywno, tylko miesza informacje proporcjonalnie do istotności.',
      caption: 'Σ wᵢ·Vᵢ',
    },
    {
      state: {
        phase: 'output',
        scoresRaw: RAW_SCORES,
        scoresScaled: SCALED_SCORES,
        weights: SOFTMAX_WEIGHTS,
        showContext: true,
      },
      narration:
        'Otrzymany wektor kontekstu trafia dalej (np. do warstwy przewidującej następne słowo w dekoderze). ' +
        'To jest kompletny, ale najprostszy wariant uwagi: JEDNO zapytanie z zewnątrz (spoza zbioru K/V) ' +
        'ogląda ustalony zestaw klucz/wartość. W kolejnym scenariuszu zobaczysz, co się zmienia, gdy to ta ' +
        'SAMA sekwencja generuje jednocześnie zapytania, klucze i wartości — to już nie jest zwykła uwaga, ' +
        'tylko self-attention.',
      caption: 'Wektor kontekstu',
    },
  ];
}

function renderAttentionBasic(state: AttnBasicState, _prev?: AttnBasicState): React.ReactNode {
  const qX = 90, qY = 80;
  const kvStartY = 170;
  const rowGap = 62;
  const cellX = 330, cellW = 46;
  const ctxX = 560, ctxY = 260;

  return (
    <>
      <text x={350} y={26} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Uwaga: jedno zapytanie nad zbiorem klucz/wartość
      </text>

      {/* Zapytanie Q */}
      <g>
        <motion.circle cx={qX} cy={qY} r={26} fill="#1d4ed8" stroke="#1e293b" strokeWidth={2}
          animate={{ scale: state.phase !== 'setup' ? 1.05 : 1 }} transition={{ duration: 0.3 }} />
        <text x={qX} y={qY + 1} textAnchor="middle" dominantBaseline="middle" fontSize={13} fontWeight="bold" fill="white">Q</text>
        <text x={qX} y={qY + 42} textAnchor="middle" fontSize={11} fill="#334155">zapytanie dekodera</text>
      </g>

      {/* K/V pary dla trzech tokenów */}
      {KEY_LABELS.map((label, i) => {
        const y = kvStartY + i * rowGap;
        const raw = state.scoresRaw[i];
        const scaled = state.scoresScaled[i];
        const w = state.weights[i];
        return (
          <g key={label}>
            <rect x={30} y={y - 20} width={130} height={40} rx={8} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.5} />
            <text x={95} y={y - 2} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#1e293b">{label}</text>
            <text x={95} y={y + 14} textAnchor="middle" fontSize={10} fill="#475569">K{i + 1} / V{i + 1}</text>

            {/* linia od Q do K/V, grubość ∝ waga po softmax */}
            <motion.line
              x1={qX + 20} y1={qY + 18} x2={30} y2={y}
              stroke="#3b82f6"
              animate={{ strokeWidth: state.phase === 'setup' ? 1 : 1 + w * 7, opacity: state.phase === 'setup' ? 0.25 : 0.35 + w * 0.6 }}
              transition={{ duration: 0.4 }}
            />

            {/* wynik: surowy, skalowany, waga — pokazywane narastająco */}
            {state.phase !== 'setup' && (
              <text x={200} y={y - 2} fontSize={11} fill="#334155">
                Q·K = {raw.toFixed(1)}
              </text>
            )}
            {(state.phase === 'scale' || state.phase === 'softmax' || state.phase === 'weighted-sum' || state.phase === 'output') && (
              <text x={200} y={y + 14} fontSize={11} fill="#334155">
                /√d_k = {scaled.toFixed(2)}
              </text>
            )}

            {/* heatmapowa komórka wagi po softmax */}
            <AttentionMatrixCell
              x={cellX} y={y - 18} size={cellW}
              weight={state.phase === 'softmax' || state.phase === 'weighted-sum' || state.phase === 'output' ? w : 0}
              label={state.phase === 'softmax' || state.phase === 'weighted-sum' || state.phase === 'output' ? w.toFixed(2) : undefined}
              highlight={i === 1}
            />

            {/* strzałka wartości do kontekstu podczas ważonej sumy */}
            {(state.phase === 'weighted-sum' || state.phase === 'output') && (
              <motion.line
                x1={cellX + cellW} y1={y} x2={ctxX - 30} y2={ctxY}
                stroke="#10b981"
                animate={{ strokeWidth: 1 + w * 6, opacity: 0.3 + w * 0.6 }}
                transition={{ duration: 0.4 }}
              />
            )}
          </g>
        );
      })}

      <text x={cellX + cellW / 2} y={kvStartY - 44} textAnchor="middle" fontSize={10} fill="#64748b">waga (softmax)</text>

      {/* wektor kontekstu */}
      <AnimatePresence>
        {state.showContext && (
          <motion.g initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <circle cx={ctxX} cy={ctxY} r={30} fill="#059669" stroke="#1e293b" strokeWidth={2} />
            <text x={ctxX} y={ctxY + 1} textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight="bold" fill="white">
              kontekst
            </text>
            <text x={ctxX} y={ctxY + 48} textAnchor="middle" fontSize={11} fill="#334155">Σ wᵢ·Vᵢ</text>
          </motion.g>
        )}
      </AnimatePresence>

      <Legend
        x={20} y={370}
        items={[
          { color: '#3b82f6', label: 'przepływ Q → K (grubość = waga)' },
          { color: '#10b981', label: 'przepływ V → kontekst (grubość = waga)' },
        ]}
      />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Self-attention: ta sama sekwencja robi Q, K i V dla siebie
// ═════════════════════════════════════════════════════════════════════════

interface SelfAttnState {
  phase: 'tokens' | 'embeddings' | 'projections' | 'scores' | 'softmax' | 'row-output' | 'full-matrix';
  activeQueryIdx: number | null; // który token jest aktualnie "zapytaniem" (wiersz macierzy)
  matrix: number[][] | null;    // pełna N x N macierz wag (null dopóki niepoliczona)
  showRowContext: boolean;
}

// Ręcznie dobrana macierz wag self-attention 4x4 (wiersz = query, kolumna = key)
// tak, by ilustrować sensowne zależności językowe:
// "Kot" patrzy głównie na siebie i trochę na "pije" (kto wykonuje czynność)
// "pije" patrzy na "Kot" (podmiot) i "mleko" (dopełnienie)
// "mleko" patrzy na "pije" (czasownik, który go dotyczy)
// "."    patrzy rozproszenie po całym zdaniu (koniec sekwencji)
const SELF_ATTN_ROWS_RAW = [
  [0.60, 0.25, 0.10, 0.05],
  [0.20, 0.15, 0.55, 0.10],
  [0.05, 0.65, 0.20, 0.10],
  [0.20, 0.25, 0.30, 0.25],
];

function buildSelfAttentionSteps(): Step<SelfAttnState>[] {
  const steps: Step<SelfAttnState>[] = [
    {
      state: { phase: 'tokens', activeQueryIdx: null, matrix: null, showRowContext: false },
      narration:
        'To samo zdanie „Kot pije mleko .", ale teraz nie ma zewnętrznego zapytania — pytamy, jak tokeny ' +
        'tego zdania odnoszą się do SIEBIE NAWZAJEM. To jest kluczowa różnica względem poprzedniego ' +
        'scenariusza: tam Q pochodziło z zewnątrz (dekoder), tutaj Q, K i V będą liczone z tej samej ' +
        'sekwencji wejściowej. Właśnie ten fakt — że źródło zapytań i źródło klucz/wartości to ten sam ' +
        'ciąg — nazywamy „self" w self-attention. Sama „uwaga" i „self-attention" to NIE synonimy: uwaga ' +
        'to ogólny mechanizm ważenia, self-attention to jego konkretny wariant z jednym wspólnym źródłem.',
      caption: 'Ta sama sekwencja',
    },
    {
      state: { phase: 'embeddings', activeQueryIdx: null, matrix: null, showRowContext: false },
      narration:
        'Każdy token ma swój wektor embeddingu (reprezentację liczbową znaczenia). To jest punkt startowy ' +
        '— na razie każdy token "zna" tylko samego siebie, nie ma jeszcze informacji o kontekście zdania.',
      caption: 'Embeddingi wejściowe',
    },
    {
      state: { phase: 'projections', activeQueryIdx: null, matrix: null, showRowContext: false },
      narration:
        'Embedding KAŻDEGO tokenu przechodzi przez trzy OSOBNE, wyuczone projekcje liniowe: W_Q, W_K, W_V. ' +
        'To daje każdemu tokenowi jego własny wektor zapytania q_i, klucza k_i i wartości v_i. To jest ' +
        'techniczne serce self-attention: te same wagi W_Q/W_K/W_V są stosowane do wszystkich tokenów, ale ' +
        'każdy token — w tym „Kot" — dostaje WŁASNE q, k, v, bo wejście (embedding) jest inne dla każdego.',
      caption: 'Wᵩ, W_K, W_V',
    },
  ];

  // krok dla każdego tokenu jako "aktualne zapytanie" — pokazujemy budowanie wiersza macierzy
  const partialMatrix: (number[] | null)[] = [null, null, null, null];
  TOKENS.forEach((tok, i) => {
    partialMatrix[i] = SELF_ATTN_ROWS_RAW[i];
    steps.push({
      state: {
        phase: 'scores',
        activeQueryIdx: i,
        matrix: partialMatrix.map((r) => (r ? [...r] : [0, 0, 0, 0])) as number[][],
        showRowContext: false,
      },
      narration:
        `Token „${tok}" pełni teraz rolę zapytania: jego wektor q_${i + 1} jest porównywany (iloczyn ` +
        `skalarny, potem skalowanie /√d_k, potem softmax) z kluczami k_1..k_4 WSZYSTKICH czterech tokenów ` +
        `— łącznie ze swoim własnym k_${i + 1}. To wypełnia wiersz ${i + 1} macierzy uwagi. Każdy token robi ` +
        'to niezależnie, więc dla sekwencji długości N dostajemy N takich wierszy — stąd macierz N×N, a nie ' +
        'pojedynczy wektor jak w poprzednim scenariuszu.',
      caption: `wiersz: „${tok}"`,
    });
  });

  steps.push({
    state: {
      phase: 'full-matrix',
      activeQueryIdx: null,
      matrix: SELF_ATTN_ROWS_RAW,
      showRowContext: false,
    },
    narration:
      'Po policzeniu wszystkich wierszy dostajemy pełną macierz uwagi N×N (tu 4×4). Wiersz i pokazuje, jak ' +
      'token i rozdziela swoją uwagę po całym zdaniu — każdy wiersz sumuje się do 1. Widać sensowne wzorce: ' +
      '„pije" najsilniej patrzy na „mleko" (dopełnienie czasownika), „mleko" najsilniej patrzy na „pije" ' +
      '(czasownik, którego dotyczy) — self-attention uczy się takich zależności składniowych/semantycznych ' +
      'bez żadnych ręcznie zaprogramowanych reguł gramatycznych.',
    caption: 'Macierz 4×4',
  });

  steps.push({
    state: {
      phase: 'row-output',
      activeQueryIdx: 1, // pokaż na przykładzie "pije"
      matrix: SELF_ATTN_ROWS_RAW,
      showRowContext: true,
    },
    narration:
      'Dla każdego tokenu nowa, kontekstowa reprezentacja to ważona suma wartości V wszystkich tokenów, z ' +
      'wagami z jego wiersza macierzy (dokładnie ten sam wzór ważonej sumy co w scenariuszu 1, tylko ' +
      'wykonany N razy równolegle). Wyjściowy wektor dla „pije" nie jest już tylko embeddingiem słowa ' +
      '„pije" w izolacji — niesie w sobie kawałek informacji o „Kot" i „mleko", bo tyle właśnie uwagi im ' +
      'poświęcił. To właśnie oznacza, że self-attention buduje reprezentacje UWZGLĘDNIAJĄCE KONTEKST.',
    caption: 'Kontekst dla „pije"',
  });

  return steps;
}

function renderSelfAttention(state: SelfAttnState, _prev?: SelfAttnState): React.ReactNode {
  const tokenX0 = 60, tokenGap = 60, tokenY = 60;
  const matrixX0 = 380, matrixY0 = 120, cell = 46;

  return (
    <>
      <text x={350} y={26} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Self-attention: sekwencja liczy Q, K, V dla samej siebie
      </text>

      {/* tokeny wejściowe jako embeddingi */}
      {TOKENS.map((tok, i) => (
        <g key={tok}>
          <motion.circle
            cx={tokenX0 + i * tokenGap} cy={tokenY} r={22}
            fill={state.activeQueryIdx === i ? '#1d4ed8' : '#64748b'}
            stroke="#1e293b" strokeWidth={2}
            animate={{ scale: state.activeQueryIdx === i ? 1.15 : 1 }}
            transition={{ duration: 0.3 }}
          />
          <text x={tokenX0 + i * tokenGap} y={tokenY + 1} textAnchor="middle" dominantBaseline="middle"
            fontSize={10} fontWeight="bold" fill="white">{tok}</text>
          {(state.phase === 'projections' || state.phase === 'scores' || state.phase === 'full-matrix' || state.phase === 'row-output') && (
            <text x={tokenX0 + i * tokenGap} y={tokenY + 40} textAnchor="middle" fontSize={9} fill="#334155">
              q{i + 1},k{i + 1},v{i + 1}
            </text>
          )}
        </g>
      ))}

      {/* etykiety kolumn macierzy (klucze) */}
      {(state.phase === 'scores' || state.phase === 'full-matrix' || state.phase === 'row-output') && TOKENS.map((tok, j) => (
        <text key={`col-${tok}`} x={matrixX0 + j * cell + cell / 2} y={matrixY0 - 10}
          textAnchor="middle" fontSize={10} fill="#475569">{tok}</text>
      ))}

      {/* macierz */}
      {state.matrix && TOKENS.map((rowTok, i) => (
        <g key={`row-${rowTok}`}>
          <text x={matrixX0 - 14} y={matrixY0 + i * cell + cell / 2 + 4} textAnchor="end" fontSize={10} fill="#475569">
            {rowTok}
          </text>
          {TOKENS.map((_colTok, j) => {
            const visible =
              state.phase === 'full-matrix' ||
              state.phase === 'row-output' ||
              (state.phase === 'scores' && state.activeQueryIdx !== null && i <= state.activeQueryIdx);
            const w = visible ? state.matrix![i][j] : 0;
            return (
              <AttentionMatrixCell
                key={`cell-${i}-${j}`}
                x={matrixX0 + j * cell} y={matrixY0 + i * cell}
                size={cell - 2}
                weight={w}
                label={visible ? w.toFixed(2) : undefined}
                highlight={state.activeQueryIdx === i}
                hue="violet"
              />
            );
          })}
        </g>
      ))}

      {/* kontekstowy wektor wyjściowy dla wybranego wiersza */}
      <AnimatePresence>
        {state.showRowContext && state.activeQueryIdx !== null && (
          <motion.g initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <circle cx={620} cy={matrixY0 + state.activeQueryIdx * cell + cell / 2} r={24} fill="#059669" stroke="#1e293b" strokeWidth={2} />
            <text x={620} y={matrixY0 + state.activeQueryIdx * cell + cell / 2 + 1}
              textAnchor="middle" dominantBaseline="middle" fontSize={9} fontWeight="bold" fill="white">
              kontekst
            </text>
          </motion.g>
        )}
      </AnimatePresence>

      <Legend
        x={20} y={280}
        items={[
          { color: '#8b5cf6', label: 'waga uwagi w macierzy (wiersz = query, kolumna = key)' },
          { color: '#1d4ed8', label: 'token aktualnie w roli zapytania' },
        ]}
      />

      <text x={20} y={400} fontSize={11} fill="#475569">
        Każdy wiersz macierzy sumuje się do 1 (softmax po kolumnach danego wiersza).
      </text>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Multi-head attention: kilka głów równolegle, potem konkatenacja
// ═════════════════════════════════════════════════════════════════════════

interface MultiHeadState {
  phase: 'intro' | 'split' | 'head1' | 'head2' | 'both-heads' | 'concat' | 'projection';
  showHead1: boolean;
  showHead2: boolean;
  showConcat: boolean;
  showFinalProj: boolean;
}

// Głowa 1: wyłapuje relację podmiot-czasownik (składniową)
const HEAD1_MATRIX = [
  [0.55, 0.35, 0.05, 0.05],
  [0.50, 0.20, 0.20, 0.10],
  [0.10, 0.60, 0.20, 0.10],
  [0.25, 0.25, 0.25, 0.25],
];
// Głowa 2: wyłapuje relację czasownik-dopełnienie / bliskość pozycyjną
const HEAD2_MATRIX = [
  [0.70, 0.20, 0.05, 0.05],
  [0.10, 0.20, 0.60, 0.10],
  [0.05, 0.55, 0.15, 0.25],
  [0.05, 0.10, 0.55, 0.30],
];

function buildMultiHeadSteps(): Step<MultiHeadState>[] {
  return [
    {
      state: { phase: 'intro', showHead1: false, showHead2: false, showConcat: false, showFinalProj: false },
      narration:
        'Jedna macierz self-attention z poprzedniego scenariusza to jeden „punkt widzenia" na zdanie. Ale ' +
        'zależności językowe bywają różnego typu naraz — składniowe (kto z kim się zgadza), semantyczne ' +
        '(co znaczy w kontekście), pozycyjne (co jest blisko). Jedna macierz Q/K/V musiałaby uśredniać te ' +
        'wszystkie sygnały w jednym zestawie wag. Multi-head attention temu zapobiega.',
      caption: 'Problem jednej głowy',
    },
    {
      state: { phase: 'split', showHead1: false, showHead2: false, showConcat: false, showFinalProj: false },
      narration:
        'Zamiast jednego zestawu W_Q, W_K, W_V, uczymy H niezależnych zestawów projekcji (tu H=2, „głowy"). ' +
        'Każda głowa ma WŁASNE wagi W_Q^h, W_K^h, W_V^h i działa na (zwykle mniejszym) podprzedziale ' +
        'wymiarów. Wszystkie głowy dostają na wejściu te same embeddingi tokenów, ale każda przekształca je ' +
        'inaczej — to jest ten sam mechanizm self-attention z poprzedniego scenariusza, uruchomiony ' +
        'RÓWNOLEGLE i NIEZALEŻNIE H razy.',
      caption: 'H niezależnych projekcji',
    },
    {
      state: { phase: 'head1', showHead1: true, showHead2: false, showConcat: false, showFinalProj: false },
      narration:
        'Głowa 1 liczy swoją własną macierz uwagi 4×4 dokładnie tak jak w scenariuszu self-attention: ' +
        'iloczyny skalarne, skalowanie, softmax po wierszach. W tym przykładzie ta głowa wyspecjalizowała ' +
        'się w relacji podmiot–czasownik: „pije" mocno patrzy na „Kot". Ważne: to nie jest ręcznie ' +
        'zaprogramowane — taki wzorzec wagi WQ/WK/WV wyuczyły się same podczas treningu, bo pomagał ' +
        'minimalizować funkcję straty.',
      caption: 'Głowa 1: składnia',
    },
    {
      state: { phase: 'head2', showHead1: true, showHead2: true, showConcat: false, showFinalProj: false },
      narration:
        'Głowa 2 liczy RÓWNOLEGLE swoją własną, zupełnie inną macierz uwagi — z innymi wagami W_Q/W_K/W_V, ' +
        'więc inny rozkład uwagi mimo tego samego wejścia. Tu głowa wyspecjalizowała się bardziej w relacji ' +
        'czasownik–dopełnienie i bliskości pozycyjnej: „pije" mocno patrzy na „mleko". Właśnie to jest sens ' +
        '„multi" — różne głowy mogą wyłapywać różne RODZAJE zależności jednocześnie, zamiast je uśredniać ' +
        'w jednej macierzy.',
      caption: 'Głowa 2: dopełnienie',
    },
    {
      state: { phase: 'both-heads', showHead1: true, showHead2: true, showConcat: false, showFinalProj: false },
      narration:
        'Obie głowy działają na tym samym zdaniu, ale ich macierze uwagi wyraźnie się różnią (porównaj ' +
        'wiersz „pije" w obu heatmapach). Gdyby użyć tylko jednej głowy, model musiałby wybrać kompromis ' +
        'między tymi dwoma wzorcami albo któryś zignorować — z wieloma głowami żaden sygnał nie ginie.',
      caption: 'Porównanie głów',
    },
    {
      state: { phase: 'concat', showHead1: true, showHead2: true, showConcat: true, showFinalProj: false },
      narration:
        'Każda głowa produkuje swój własny wektor kontekstu dla każdego tokenu (ważoną sumę swoich ' +
        'wartości V^h). Wyjścia wszystkich H głów dla danego tokenu są sklejane (konkatenowane) w jeden, ' +
        'dłuższy wektor: concat(head_1, ..., head_H). To wciąż surowe, niepołączone informacje z różnych ' +
        '„punktów widzenia" — obok siebie, jeszcze nie zmieszane.',
      caption: 'Konkatenacja',
    },
    {
      state: { phase: 'projection', showHead1: true, showHead2: true, showConcat: true, showFinalProj: true },
      narration:
        'Sklejony wektor przechodzi przez JESZCZE JEDNĄ wyuczoną projekcję liniową W_O, która miesza ' +
        'informacje z różnych głów w jeden wyjściowy wektor o docelowym wymiarze. Bez tej ostatniej ' +
        'projekcji głowy zostałyby po prostu ułożone obok siebie bez interakcji — W_O pozwala modelowi ' +
        'nauczyć się, jak ważyć i łączyć wkład poszczególnych głów. To domyka blok multi-head attention.',
      caption: 'Projekcja W_O',
    },
  ];
}

function renderMultiHead(state: MultiHeadState, _prev?: MultiHeadState): React.ReactNode {
  const cell = 34;
  const head1X = 60, head1Y = 90;
  const head2X = 300, head2Y = 90;
  const concatX = 560;

  const renderHeadMatrix = (originX: number, originY: number, matrix: number[][], hue: 'blue' | 'amber', title: string) => (
    <g>
      <text x={originX + (cell * 4) / 2} y={originY - 24} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#0f172a">
        {title}
      </text>
      {TOKENS.map((tok, j) => (
        <text key={`h-col-${title}-${j}`} x={originX + j * cell + cell / 2} y={originY - 8}
          textAnchor="middle" fontSize={8} fill="#64748b">{tok}</text>
      ))}
      {TOKENS.map((rowTok, i) => (
        <g key={`h-row-${title}-${i}`}>
          <text x={originX - 6} y={originY + i * cell + cell / 2 + 3} textAnchor="end" fontSize={8} fill="#64748b">
            {rowTok}
          </text>
          {TOKENS.map((_c, j) => (
            <AttentionMatrixCell
              key={`h-cell-${title}-${i}-${j}`}
              x={originX + j * cell} y={originY + i * cell}
              size={cell - 2}
              weight={matrix[i][j]}
              hue={hue}
            />
          ))}
        </g>
      ))}
    </g>
  );

  return (
    <>
      <text x={350} y={26} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Multi-head attention: kilka głów równolegle, potem konkatenacja i projekcja
      </text>

      {state.phase === 'intro' && (
        <g>
          {renderHeadMatrix(280, 140, SELF_ATTN_ROWS_RAW_FOR_INTRO, 'blue', 'Jedna głowa — jeden kompromis')}
        </g>
      )}

      {state.phase === 'split' && (
        <g>
          <text x={350} y={110} textAnchor="middle" fontSize={11} fill="#334155">
            Tokeny wejściowe → H niezależnych zestawów W_Q^h, W_K^h, W_V^h
          </text>
          <text x={180} y={160} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#1d4ed8">Głowa 1</text>
          <text x={520} y={160} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#f59e0b">Głowa 2</text>
        </g>
      )}

      {(state.phase === 'head1' || state.phase === 'head2' || state.phase === 'both-heads' || state.phase === 'concat' || state.phase === 'projection') && (
        <>
          {state.showHead1 && renderHeadMatrix(head1X, head1Y, HEAD1_MATRIX, 'blue', 'Głowa 1 (składnia)')}
          {state.showHead2 && renderHeadMatrix(head2X, head2Y, HEAD2_MATRIX, 'amber', 'Głowa 2 (dopełnienie)')}
        </>
      )}

      <AnimatePresence>
        {state.showConcat && (
          <motion.g initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <rect x={concatX - 10} y={70} width={90} height={160} rx={8} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.5} />
            <text x={concatX + 35} y={60} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#0f172a">concat</text>
            <rect x={concatX} y={80} width={70} height={65} rx={4} fill="#3b82f6" fillOpacity={0.5} />
            <text x={concatX + 35} y={115} textAnchor="middle" fontSize={9} fill="#1e293b">head₁ wyjście</text>
            <rect x={concatX} y={155} width={70} height={65} rx={4} fill="#f59e0b" fillOpacity={0.5} />
            <text x={concatX + 35} y={190} textAnchor="middle" fontSize={9} fill="#1e293b">head₂ wyjście</text>
          </motion.g>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.showFinalProj && (
          <motion.g initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <motion.line x1={concatX + 80} y1={150} x2={concatX + 140} y2={150} stroke="#1e293b" strokeWidth={2} markerEnd="url(#arrow-mh)" />
            <circle cx={concatX + 175} cy={150} r={32} fill="#059669" stroke="#1e293b" strokeWidth={2} />
            <text x={concatX + 175} y={148} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight="bold" fill="white">W_O</text>
            <text x={concatX + 175} y={162} textAnchor="middle" dominantBaseline="middle" fontSize={8} fill="white">projekcja</text>
            <text x={concatX + 175} y={200} textAnchor="middle" fontSize={10} fill="#334155">wyjście multi-head</text>
          </motion.g>
        )}
      </AnimatePresence>

      <defs>
        <marker id="arrow-mh" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#1e293b" />
        </marker>
      </defs>

      <Legend
        x={20} y={380}
        items={[
          { color: '#3b82f6', label: 'głowa 1 — heatmapa uwagi' },
          { color: '#f59e0b', label: 'głowa 2 — heatmapa uwagi' },
          { color: '#059669', label: 'projekcja wyjściowa W_O' },
        ]}
      />
    </>
  );
}

// Uśredniona macierz "jednej głowy" użyta wyłącznie w kroku wprowadzającym scenariusza 3,
// żeby zilustrować punkt wyjścia (kompromis) przed rozdzieleniem na głowy.
const SELF_ATTN_ROWS_RAW_FOR_INTRO = SELF_ATTN_ROWS_RAW.map((row, i) =>
  row.map((_, j) => (HEAD1_MATRIX[i][j] + HEAD2_MATRIX[i][j]) / 2)
);

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Wstęp: trzy różne, choć powiązane mechanizmy</h3>
    <p>
      „Mechanizm uwagi", „self-attention" i „multi-head attention" to trzy odrębne pojęcia, które łatwo ze
      sobą pomylić, bo w mowie potocznej często mówi się po prostu „attention" na wszystkie trzy naraz.
      W tym temacie każdy dostaje osobny scenariusz z tym samym przykładowym zdaniem „Kot pije mleko .",
      żeby różnicę było widać na tym samym materiale, a nie na abstrakcyjnych symbolach.
    </p>

    <h3>1. Attention (mechanizm uwagi) — pojęcie bazowe</h3>
    <p>
      Mamy jeden wektor <strong>zapytania</strong> Q (query) oraz zbiór par <strong>klucz/wartość</strong>{' '}
      (key/value), K<sub>i</sub>/V<sub>i</sub>. Zapytanie zwykle pochodzi z INNEGO miejsca niż klucze i
      wartości — klasyczny przykład: w architekturze enkoder–dekoder zapytanie to stan dekodera, a klucze
      i wartości pochodzą z wyjść enkodera. Krok po kroku:
    </p>
    <ol>
      <li>Wynik dopasowania (score) dla każdego i: iloczyn skalarny zapytania i klucza, przeskalowany.</li>
      <li>Softmax po wszystkich wynikach → wagi uwagi, nieujemne, sumujące się do 1.</li>
      <li>Ważona suma wartości V<sub>i</sub> z tymi wagami → wektor kontekstu (wyjście uwagi).</li>
    </ol>
    <p>Wzór na wynik dopasowania (scaled dot-product attention):</p>
    <Tex math="\text{score}(Q, K_i) = \frac{Q \cdot K_i}{\sqrt{d_k}}" block />
    <p>Softmax zamieniający wyniki na wagi uwagi:</p>
    <Tex math="w_i = \frac{\exp(\text{score}_i)}{\sum_j \exp(\text{score}_j)}" block />
    <p>Wektor kontekstu jako ważona suma wartości:</p>
    <Tex math="\text{context} = \sum_i w_i \, V_i" block />
    <p>
      Skalowanie przez <Tex math="\sqrt{d_k}" /> zapobiega temu, by przy dużym wymiarze wektorów iloczyny
      skalarne rosły do bardzo dużych wartości — bez tego softmax staje się prawie one-hot, a gradienty
      używane do uczenia prawie zanikają.
    </p>

    <h3>2. Self-attention — attention, gdzie Q, K, V pochodzą z TEJ SAMEJ sekwencji</h3>
    <p>
      <strong>To nie jest to samo co „attention" ogólnie.</strong> Self-attention to konkretny wariant, w
      którym zapytania, klucze i wartości nie przychodzą z zewnątrz — są liczone z tych samych tokenów
      wejściowych. Embedding każdego tokenu przechodzi przez trzy osobne, wyuczone projekcje liniowe
      W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>, dając temu tokenowi jego własne q, k, v. Następnie
      KAŻDY token pełni rolę zapytania i porównuje się z kluczami WSZYSTKICH tokenów (łącznie ze sobą) —
      dla sekwencji o długości N daje to macierz uwagi N×N zamiast pojedynczego wektora wag. Każdy wiersz
      tej macierzy to rozkład uwagi jednego tokenu po całej sekwencji (sumuje się do 1). Efekt: reprezentacja
      każdego tokenu na wyjściu jest już „naświetlona kontekstem" całego zdania, a nie tylko znaczeniem
      słowa w izolacji.
    </p>

    <h3>3. Multi-head attention — wiele niezależnych głów self-attention równolegle</h3>
    <p>
      Jeden zestaw W<sub>Q</sub>/W<sub>K</sub>/W<sub>V</sub> zmusza model do uśredniania różnych typów
      zależności (składniowych, semantycznych, pozycyjnych) w jednej macierzy wag. Multi-head attention
      uczy H niezależnych zestawów projekcji („głów"), z których każdy oblicza WŁASNĄ macierz self-attention
      na tym samym wejściu — każda głowa może się wyspecjalizować w innym rodzaju relacji między tokenami.
      Wyjścia wszystkich głów są konkatenowane, a potem przepuszczone przez jedną dodatkową, wyuczoną
      projekcję liniową W<sub>O</sub>, która miesza informacje z różnych głów w końcowy wektor wyjściowy:
    </p>
    <Tex math="\text{MultiHead}(Q,K,V) = \text{Concat}(\text{head}_1, \dots, \text{head}_H)\, W_O" block />
    <p>gdzie każda głowa to niezależna instancja scaled dot-product attention:</p>
    <Tex math="\text{head}_h = \text{Attention}(Q W_Q^h,\; K W_K^h,\; V W_V^h)" block />

    <h3>Częsta pomyłka do skorygowania</h3>
    <p>
      Traktowanie „attention", „self-attention" i „multi-head attention" jako synonimów jednego rozmytego
      „mechanizmu uwagi" to błąd — to trzy poziomy tego samego pomysłu: (1) uwaga to ogólny wzorzec
      ważenia zapytania po klucz/wartość, (2) self-attention precyzuje SKĄD biorą się Q/K/V (z tej samej
      sekwencji, dając macierz N×N zamiast wektora), (3) multi-head to wielokrotne, równoległe uruchomienie
      self-attention z różnymi wyuczonymi projekcjami, sklejone i zrzutowane jedną dodatkową warstwą.
      Transformery (i modele na nich oparte, jak BERT czy GPT) budują swoje bloki właśnie z multi-head
      self-attention — bez zrozumienia tych trzech warstw pojęciowych trudno zrozumieć, dlaczego BERT i GPT
      w ogóle działają.
    </p>

    <h3>Złożoność</h3>
    <ul>
      <li>
        Self-attention dla sekwencji długości N i wymiaru d: czas i pamięć{' '}
        <Tex math="O(N^2 \cdot d)" /> — każdy token porównuje się z każdym innym.
      </li>
      <li>
        Multi-head z H głowami o wymiarze d/H każda: sumaryczny koszt pozostaje rzędu{' '}
        <Tex math="O(N^2 \cdot d)" />, bo głowy dzielą łączny wymiar modelu, a liczą się równolegle.
      </li>
    </ul>

    <h3>Gwarancje / ograniczenia</h3>
    <p>
      Wagi uwagi zawsze sumują się do 1 w obrębie danego zapytania (wiersza), więc wynik jest zawsze
      wypukłą kombinacją wartości — nigdy ekstrapolacją poza nie. Sam mechanizm uwagi nie ma wbudowanego
      pojęcia kolejności tokenów (to dodaje się osobno przez positional encoding) — self-attention z
      definicji jest permutacyjnie niezmiennicze względem kolejności wejść, dopóki nie doda się informacji
      o pozycji.
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '09',
    slug: '09-attention-self-multihead',
    title: 'Mechanizm uwagi: attention → self-attention → multi-head',
    category: 'sieci-neuronowe-uwaga',
    summary:
      'Od pojedynczego zapytania nad klucz/wartość, przez self-attention (macierz N×N na tej samej ' +
      'sekwencji), po multi-head attention (kilka niezależnych głów sklejonych jedną projekcją) — na ' +
      'jednym przykładowym zdaniu.',
  },

  theory,

  scenarios: [
    {
      id: 'attention-podstawy',
      title: '1. Attention (podstawy)',
      description: 'Jedno zapytanie Q ogląda zbiór par klucz/wartość K/V — score, skalowanie, softmax, ważona suma.',
      build: buildAttentionBasicSteps,
      render: renderAttentionBasic,
    },
    {
      id: 'self-attention',
      title: '2. Self-attention',
      description: 'Ta sama sekwencja liczy własne Q, K, V — każdy token ogląda każdy inny, macierz N×N.',
      build: buildSelfAttentionSteps,
      render: renderSelfAttention,
    },
    {
      id: 'multi-head',
      title: '3. Multi-head attention',
      description: 'Kilka niezależnych głów self-attention równolegle, konkatenacja i projekcja W_O.',
      build: buildMultiHeadSteps,
      render: renderMultiHead,
    },
  ],
};

export default module;

// Nieużywane importy — zachowane celowo, jeśli TypeScript zgłosi że któryś jest zbędny, zostanie usunięty.
void StateBadge;

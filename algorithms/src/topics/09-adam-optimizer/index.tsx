import React from 'react';
import { motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { ProcessNode } from '../../sim/primitives/ProcessNode';
import { StateBadge } from '../../sim/primitives/StateBadge';
import { OptimizerMomentBar } from '../../sim/primitives/OptimizerMomentBar';

// ═════════════════════════════════════════════════════════════════════════
// JEDEN KONKRETNY KROK AKTUALIZACJI JEDNEJ WAGI — wszystkie liczby policzone
// raz przy starcie modułu (jedno źródło prawdy dla narracji i wzorów).
// Kontekst: krok t=3 treningu, po dwóch wcześniejszych krokach (m_{t-1}, v_{t-1}).
// ═════════════════════════════════════════════════════════════════════════

const W0 = 1.5;
const G = 0.4;
const M_PREV = 0.1;
const V_PREV = 0.05;
const T = 3;

const ETA = 0.1;
const B1 = 0.9;
const B2 = 0.999;
const EPS = 1e-8;

function fmt(n: number, d = 4): string { return n.toFixed(d); }

// ── SGD ─────────────────────────────────────────────────────────────────
const STEP_SGD = ETA * G;
const W_SGD = W0 - STEP_SGD;

// ── Moment pierwszy ─────────────────────────────────────────────────────
const M = B1 * M_PREV + (1 - B1) * G;

// ── Moment drugi ────────────────────────────────────────────────────────
const G2 = G * G;
const V = B2 * V_PREV + (1 - B2) * G2;

// ── Korekta biasu ───────────────────────────────────────────────────────
const BC1 = 1 - Math.pow(B1, T);
const BC2 = 1 - Math.pow(B2, T);
const M_HAT = M / BC1;
const V_HAT = V / BC2;

// ── Adam ────────────────────────────────────────────────────────────────
const SQRT_V_HAT = Math.sqrt(V_HAT);
const ADAM_RATIO = M_HAT / (SQRT_V_HAT + EPS);
const STEP_ADAM = ETA * ADAM_RATIO;
const W_ADAM = W0 - STEP_ADAM;

// ── Layout ────────────────────────────────────────────────────────────────
const TITLE_Y = 20;
const WEIGHT = { x: 130, y: 175 };
const GRAD = { x: 300, y: 175 };
const FORMULA_X = 16;
const FORMULA_Y = 335;
const FORMULA_W = 668;
const BAR_X = 470;
const BAR_W = 130;

interface FormulaLine { note?: string; math: string }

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

interface MomentBars {
  showM: boolean;
  showV: boolean;
  showMHat: boolean;
  showVHat: boolean;
  highlight?: 'm' | 'v' | 'mHat' | 'vHat';
}

interface BaseState {
  formulas: FormulaLine[];
  showGradient: boolean;
  showUpdateArrow: boolean;
  weightLabel: string;
  weightStatus: 'idle' | 'active' | 'waiting' | 'coordinator' | 'failed' | 'elected' | 'blocked';
  stepBadge?: string;
  compareSgd?: boolean;
  moments: MomentBars;
}

function drawWeightBlock(state: BaseState) {
  return (
    <>
      <ProcessNode
        x={WEIGHT.x} y={WEIGHT.y}
        label="w"
        sublabel={state.weightLabel}
        status={state.weightStatus}
        r={34}
      />
      {state.showGradient && (
        <>
          <motion.line
            x1={WEIGHT.x + 40} y1={WEIGHT.y}
            x2={GRAD.x - 40} y2={GRAD.y}
            stroke="#dc2626" strokeWidth={2.5}
            markerEnd="url(#adam-arrow)"
            initial={false}
            animate={{ opacity: 1 }}
          />
          <ProcessNode
            x={GRAD.x} y={GRAD.y}
            label="g_t"
            sublabel={fmt(G, 2)}
            status="active"
            r={30}
          />
        </>
      )}
      {state.showUpdateArrow && (
        <motion.text
          x={(WEIGHT.x + GRAD.x) / 2} y={WEIGHT.y + 58}
          textAnchor="middle" fontSize={10.5} fill="#047857" fontWeight="bold"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        >
          aktualizacja wagi
        </motion.text>
      )}
      {state.stepBadge && (
        <StateBadge x={WEIGHT.x} y={WEIGHT.y - 58} label={state.stepBadge} variant="info" width={72} />
      )}
    </>
  );
}

function drawMomentBars(state: MomentBars) {
  const maxM = Math.max(M_HAT, M, 0.5);
  const maxV = Math.max(V_HAT, V, 1);
  const { x, y } = { x: BAR_X, y: 70 };

  return (
    <>
      <text x={x + BAR_W / 2} y={y - 14} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#64748b">
        estymaty bieżące
      </text>
      {state.showM && (
        <OptimizerMomentBar
          x={x} y={y}
          width={BAR_W} value={M} maxValue={maxM}
          label="m_t (moment 1.)"
          valueLabel={fmt(M, 4)}
          color="#3b82f6"
          highlight={state.highlight === 'm'}
        />
      )}
      {state.showV && (
        <OptimizerMomentBar
          x={x} y={y + 38}
          width={BAR_W} value={V} maxValue={maxV}
          label="v_t (moment 2.)"
          valueLabel={fmt(V, 5)}
          color="#8b5cf6"
          highlight={state.highlight === 'v'}
        />
      )}
      {state.showMHat && (
        <OptimizerMomentBar
          x={x} y={y + 76}
          width={BAR_W} value={M_HAT} maxValue={maxM}
          label="m̂_t (po korekcie)"
          valueLabel={fmt(M_HAT, 4)}
          color="#0d9488"
          highlight={state.highlight === 'mHat'}
        />
      )}
      {state.showVHat && (
        <OptimizerMomentBar
          x={x} y={y + 114}
          width={BAR_W} value={V_HAT} maxValue={maxV}
          label="v̂_t (po korekcie)"
          valueLabel={fmt(V_HAT, 2)}
          color="#d97706"
          highlight={state.highlight === 'vHat'}
        />
      )}
    </>
  );
}

function renderBase(title: string, state: BaseState) {
  return (
    <>
      <defs>
        <marker id="adam-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#dc2626" />
        </marker>
      </defs>
      <text x={350} y={TITLE_Y} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        {title}
      </text>
      {drawWeightBlock(state)}
      {drawMomentBars(state.moments)}
      {state.compareSgd && (
        <>
          <StateBadge x={280} y={280} label={`SGD: Δw=${fmt(STEP_SGD, 4)}`} variant="warning" width={130} />
          <StateBadge x={480} y={280} label={`Adam: Δw=${fmt(STEP_ADAM, 4)}`} variant="success" width={130} />
        </>
      )}
      <FormulaPanel lines={state.formulas} />
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 1 — SGD baseline
// ═════════════════════════════════════════════════════════════════════════

function buildSgdSteps(): Step<BaseState>[] {
  return [
    {
      state: {
        formulas: [],
        showGradient: false,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'idle',
        stepBadge: `t=${T}`,
        moments: { showM: false, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        `Zaczynamy od jednej wagi w= ${fmt(W0, 2)} w kroku t=${T} treningu. Po propagacji wstecznej mamy ` +
        `gradient g_t=${fmt(G, 2)} — kierunek najszybszego wzrostu straty. Najprostsza metoda aktualizacji to ` +
        'spadek gradientu (SGD, stochastic gradient descent): odejmujemy od wagi małą część gradientu. To ' +
        'punkt odniesienia, od którego Adam będzie się różnił.',
      caption: 'Jedna waga, krok t=3',
    },
    {
      state: {
        formulas: [{ note: 'SGD:', math: String.raw`w \leftarrow w - \eta\cdot g_t` }],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        stepBadge: `η=${fmt(ETA, 2)}`,
        moments: { showM: false, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        `Pojawia się gradient g_t=${fmt(G, 2)}. SGD używa JEDNEGO globalnego współczynnika uczenia η=${fmt(ETA, 2)} ` +
        'dla wszystkich wag i wszystkich kroków — ten sam mnożnik niezależnie od tego, czy gradient był duży, ' +
        'mały, stabilny czy skaczący. Nie ma pamięci poprzednich gradientów (brak momentu) ani skalowania ' +
        'względem wielkości ostatnich gradientów.',
      caption: 'Gradient g_t',
    },
    {
      state: {
        formulas: [
          { note: 'podstawienie:', math: String.raw`w \leftarrow ${fmt(W0, 2)} - ${fmt(ETA, 2)}\cdot ${fmt(G, 2)} = ${fmt(W_SGD, 4)}` },
        ],
        showGradient: true,
        showUpdateArrow: true,
        weightLabel: `${fmt(W0, 2)}→${fmt(W_SGD, 4)}`,
        weightStatus: 'active',
        stepBadge: `Δw=${fmt(STEP_SGD, 4)}`,
        moments: { showM: false, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        `Krok SGD: w spada z ${fmt(W0, 2)} do ${fmt(W_SGD, 4)} — efektywna zmiana Δw = η·g = ${fmt(STEP_SGD, 4)}. ` +
        'To działa, ale ma ograniczenia: (1) jeden η dla wszystkich parametrów — trudno dobrać, bo różne wagi ' +
        'mają gradienty o różnych skalach; (2) brak pamięci — jeśli gradienty oscylują (schodzimy doliną ' +
        'wąską i "meandrujemy"), SGD skacze z boku na bok zamiast płynnie iść do minimum; (3) brak adaptacji — ' +
        'duży gradient dostaje ten sam krok co mały, co grozi niestabilnością lub bardzo powolnym uczeniem.',
      caption: 'Krok SGD z liczbami',
    },
    {
      state: {
        formulas: [{ note: 'efektywny krok SGD:', math: String.raw`\Delta w_{\text{SGD}} = \eta\cdot g_t = ${fmt(STEP_SGD, 4)}` }],
        showGradient: true,
        showUpdateArrow: true,
        weightLabel: fmt(W_SGD, 4),
        weightStatus: 'coordinator',
        moments: { showM: false, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        'Podsumowanie SGD: prosty, ale "ślepy" — nie wie, czy gradienty były ostatnio duże czy małe, nie ' +
        'wygładza oscylacji i nie dostosowuje kroku per-parametr. Adam łączy dwie idee, które te problemy ' +
        'adresują: wygładzanie gradientów (moment pierwszy, jak momentum) i skalowanie kroku względem ' +
        'wielkości ostatnich gradientów (moment drugi, jak RMSprop). Zaczynamy od momentu pierwszego.',
      caption: 'Ograniczenia SGD',
    },
  ];
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 2 — Moment pierwszy (momentum)
// ═════════════════════════════════════════════════════════════════════════

function buildMoment1Steps(): Step<BaseState>[] {
  return [
    {
      state: {
        formulas: [{ note: 'EMA gradientów:', math: String.raw`m_t = \beta_1 m_{t-1} + (1-\beta_1)\,g_t` }],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        stepBadge: `β₁=${B1}`,
        moments: { showM: false, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        `Adam utrzymuje wykładniczą średnią ruchomą (EMA) gradientów — moment pierwszego rzędu m_t. Wzór: ` +
        `m_t = β₁·m_{t-1} + (1-β₁)·g_t, gdzie β₁=${B1} (typowa wartość). To jak "pamięć" kierunku: ` +
        'nowy gradient miesza się z poprzednią estymatą — wygładza szum minibatchy i redukuje oscylacje, ' +
        'podobnie jak klasyczne momentum.',
      caption: 'Moment pierwszy',
    },
    {
      state: {
        formulas: [
          { note: 'stan z poprzednich kroków:', math: String.raw`m_{t-1} = ${fmt(M_PREV, 2)},\quad g_t = ${fmt(G, 2)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: false, showMHat: false, showVHat: false, highlight: 'm' },
      },
      narration:
        `Z poprzednich kroków treningu mamy m_{t-1}=${fmt(M_PREV, 2)} — skumulowana estymata kierunku. ` +
        `Bieżący gradient to g_t=${fmt(G, 2)}. EMA bierze ${(1 - B1) * 100}% nowego gradientu i ` +
        `${B1 * 100}% starej estymaty — większość wagi leży na historii, co stabilizuje kierunek aktualizacji.`,
      caption: 'm_{t-1} i g_t',
    },
    {
      state: {
        formulas: [
          { note: 'obliczenie:', math: String.raw`m_t = ${B1}\cdot ${fmt(M_PREV, 2)} + ${fmt(1 - B1, 1)}\cdot ${fmt(G, 2)} = ${fmt(M, 4)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: false, showMHat: false, showVHat: false, highlight: 'm' },
      },
      narration:
        `Podstawiamy: m_t = ${B1}·${fmt(M_PREV, 2)} + ${fmt(1 - B1, 1)}·${fmt(G, 2)} = ${fmt(M, 4)}. Zwróć uwagę: ` +
        `m_t=${fmt(M, 4)} jest bliżej historii (${fmt(M_PREV, 2)}) niż surowego gradientu (${fmt(G, 2)}) — ` +
        'to właśnie wygładzanie. Gdyby gradienty przez kilka kroków szły w tym samym kierunku, m rosłoby ' +
        'szybciej i "przyspieszało" aktualizację (efekt momentum). Gdyby oscylowały, m byłoby mniejsze i ' +
        'krok bardziej ostrożny.',
      caption: `m_t = ${fmt(M, 4)}`,
    },
    {
      state: {
        formulas: [{ note: 'wynik:', math: String.raw`m_t = ${fmt(M, 4)}` }],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        'Moment pierwszy sam w sobie odpowiada za KIERUNEK aktualizacji (wygładzony gradient). Ale Adam ' +
        'potrzebuje też informacji o SKALI gradientów — żeby dostosować wielkość kroku per-parametr. Do tego ' +
        'służy moment drugiego rzędu v_t, liczony z kwadratów gradientów (jak RMSprop).',
      caption: 'Dalej: moment drugi',
    },
  ];
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 3 — Moment drugi (RMSprop-like)
// ═════════════════════════════════════════════════════════════════════════

function buildMoment2Steps(): Step<BaseState>[] {
  return [
    {
      state: {
        formulas: [{ note: 'EMA kwadratów gradientów:', math: String.raw`v_t = \beta_2 v_{t-1} + (1-\beta_2)\,g_t^2` }],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        stepBadge: `β₂=${B2}`,
        moments: { showM: true, showV: false, showMHat: false, showVHat: false },
      },
      narration:
        `Moment drugiego rzędu v_t to wykładnicza średnia KWADRATÓW gradientów: v_t = β₂·v_{t-1} + (1-β₂)·g_t², ` +
        `β₂=${B2}. Śledzi "jak duże były ostatnie gradienty" — nie kierunek, tylko wielkość. To mechanizm ` +
        'podobny do RMSprop: parametry z dużymi, niestabilnymi gradientami dostaną mniejszy efektywny krok, ' +
        'bo dzielimy przez √v̂.',
      caption: 'Moment drugi',
    },
    {
      state: {
        formulas: [
          { note: 'stan z poprzednich kroków:', math: String.raw`v_{t-1} = ${fmt(V_PREV, 2)},\quad g_t^2 = ${fmt(G2, 2)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: false, showVHat: false, highlight: 'v' },
      },
      narration:
        `Z historii mamy v_{t-1}=${fmt(V_PREV, 2)} — średnia kwadratów gradientów z poprzednich kroków. ` +
        `Bieżący kwadrat gradientu: g_t² = ${fmt(G, 2)}² = ${fmt(G2, 2)}. β₂=${B2} jest bliskie 1, więc v ` +
        'zmienia się bardzo powoli — pamięć jest długa, co stabilizuje skalowanie kroku.',
      caption: 'v_{t-1} i g_t²',
    },
    {
      state: {
        formulas: [
          { note: 'obliczenie:', math: String.raw`v_t = ${B2}\cdot ${fmt(V_PREV, 2)} + ${fmt(1 - B2, 3)}\cdot ${fmt(G2, 2)} = ${fmt(V, 5)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: false, showVHat: false, highlight: 'v' },
      },
      narration:
        `v_t = ${B2}·${fmt(V_PREV, 2)} + ${fmt(1 - B2, 3)}·${fmt(G2, 2)} = ${fmt(V, 5)}. Wartość rośnie ` +
        'nieznacznie (bo g_t² wnosi nowy składnik). W późniejszym kroku Adam podzieli m̂ przez √v̂ — duże v̂ ' +
        'oznacza "tu gradienty były duże, więc zmniejsz krok", małe v̂ — "tu gradienty były małe, możesz iść ' +
        'odważniej". To jest adaptacja learning rate PER-PARAMETR, nie jeden globalny η.',
      caption: `v_t = ${fmt(V, 5)}`,
    },
    {
      state: {
        formulas: [
          { note: 'm_t (z poprzedniego scenariusza):', math: String.raw`m_t = ${fmt(M, 4)}` },
          { note: 'v_t:', math: String.raw`v_t = ${fmt(V, 5)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: false, showVHat: false },
      },
      narration:
        'Mamy teraz oba surowe momenty: m_t (kierunek, wygładzony) i v_t (skala, z kwadratów). Ale na ' +
        'początku treningu oba są ZANIŻONE — inicjalizujemy m₀=0 i v₀=0, więc pierwsze kroki dają m_t i v_t ' +
        'zbliżone do zera, co zafałszowałoby aktualizację. Stąd korekta biasu.',
      caption: 'Dalej: korekta biasu',
    },
  ];
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 4 — Korekta biasu
// ═════════════════════════════════════════════════════════════════════════

function buildBiasSteps(): Step<BaseState>[] {
  return [
    {
      state: {
        formulas: [
          { note: 'korekta:', math: String.raw`\hat m_t = \frac{m_t}{1-\beta_1^t},\quad \hat v_t = \frac{v_t}{1-\beta_2^t}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        stepBadge: `t=${T}`,
        moments: { showM: true, showV: true, showMHat: false, showVHat: false },
      },
      narration:
        `Na początku treningu m i v startują od zera i "rozgrzewają się" powoli (bo β bliskie 1). Przy małym t ` +
        `m_t i v_t są systematycznie ZANIŻONE względem prawdziwej średniej gradientów. Korekta biasu dzieli je ` +
        `przez (1-β^t), co na wczesnych krokach (małe t) ZWIĘKSZA estymaty do rozsądnej skali. Przy dużym t ` +
        'mianownik → 1 i korekta praktycznie znika.',
      caption: 'Po co korekta biasu',
    },
    {
      state: {
        formulas: [
          { note: 'mianownik dla m:', math: String.raw`1-\beta_1^t = 1-${B1}^${T} = ${fmt(BC1, 4)}` },
          { note: 'm̂_t:', math: String.raw`\hat m_t = \frac{${fmt(M, 4)}}{${fmt(BC1, 4)}} = ${fmt(M_HAT, 4)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: true, showVHat: false, highlight: 'mHat' },
      },
      narration:
        `Dla t=${T}: 1-β₁^t = 1-${B1}³ = ${fmt(BC1, 4)}. Skorygowany moment: m̂_t = ${fmt(M, 4)}/${fmt(BC1, 4)} = ` +
        `${fmt(M_HAT, 4)} — prawie ${(M_HAT / M).toFixed(1)}× większy niż surowe m_t=${fmt(M, 4)}. Bez tej ` +
        'korekty pierwsze kroki Adam brałby zbyt małe aktualizacje i uczenie startowałoby bardzo wolno. To ' +
        'NIE jest inicjalizacja wag (Adam nie służy do inicjalizacji wag sieci — to częsta pomyłka na egzaminie).',
      caption: `m̂_t = ${fmt(M_HAT, 4)}`,
    },
    {
      state: {
        formulas: [
          { note: 'mianownik dla v:', math: String.raw`1-\beta_2^t = 1-${B2}^${T} = ${fmt(BC2, 6)}` },
          { note: 'v̂_t:', math: String.raw`\hat v_t = \frac{${fmt(V, 5)}}{${fmt(BC2, 6)}} = ${fmt(V_HAT, 2)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: true, showVHat: true, highlight: 'vHat' },
      },
      narration:
        `Dla v korekta jest DUŻO silniejsza, bo β₂=${B2} jest bliżej 1: 1-β₂^t = ${fmt(BC2, 6)} — bardzo mały ` +
        `mianownik. v̂_t = ${fmt(V, 5)}/${fmt(BC2, 6)} ≈ ${fmt(V_HAT, 2)} — skok z ${fmt(V, 5)} do ${fmt(V_HAT, 2)}. ` +
        'To kompensuje fakt, że v startuje od zera i przez wiele kroków pozostaje zaniżone. √v̂ będzie dzielnikiem ' +
        'w finalnej aktualizacji — stąd Adam "normalizuje" krok względem wariancji gradientów.',
      caption: `v̂_t ≈ ${fmt(V_HAT, 2)}`,
    },
    {
      state: {
        formulas: [
          { note: 'po korekcie:', math: String.raw`\hat m_t = ${fmt(M_HAT, 4)},\quad \hat v_t = ${fmt(V_HAT, 2)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: true, showVHat: true },
      },
      narration:
        'Mamy skorygowane estymaty gotowe do aktualizacji. Kluczowa intuicja egzaminacyjna: Adam automatycznie ' +
        'dostosowuje efektywną prędkość uczenia per-parametr, normalizując przez wariancję gradientów (√v̂) i ' +
        'wygładzając kierunek (m̂). To NIE jest regularyzacja sieci, NIE kontroluje dropoutu — służy wyłącznie ' +
        'optymalizacji wag podczas treningu.',
      caption: 'Dalej: aktualizacja Adam',
    },
  ];
}

// ═════════════════════════════════════════════════════════════════════════
// SCENARIUSZ 5 — Aktualizacja Adam + porównanie z SGD
// ═════════════════════════════════════════════════════════════════════════

function buildAdamSteps(): Step<BaseState>[] {
  return [
    {
      state: {
        formulas: [
          { note: 'reguła Adam:', math: String.raw`w \leftarrow w - \eta\cdot\frac{\hat m_t}{\sqrt{\hat v_t}+\varepsilon}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        stepBadge: `ε=${EPS}`,
        moments: { showM: true, showV: true, showMHat: true, showVHat: true },
      },
      narration:
        'Finalna reguła Adam łączy oba momenty: aktualizacja idzie w kierunku skorygowanego, wygładzonego ' +
        'gradientu m̂, ale wielkość kroku jest podzielona przez √v̂ (plus małe ε dla stabilności numerycznej, ' +
        'żeby nie dzielić przez zero). Efektywny krok per-parametr to η·m̂/(√v̂+ε) — adaptacyjny learning rate.',
      caption: 'Reguła Adam',
    },
    {
      state: {
        formulas: [
          { note: '√v̂:', math: String.raw`\sqrt{\hat v_t} = \sqrt{${fmt(V_HAT, 2)}} = ${fmt(SQRT_V_HAT, 4)}` },
          { note: 'iloraz:', math: String.raw`\frac{\hat m_t}{\sqrt{\hat v_t}+\varepsilon} = \frac{${fmt(M_HAT, 4)}}{${fmt(SQRT_V_HAT, 4)}} \approx ${fmt(ADAM_RATIO, 4)}` },
        ],
        showGradient: true,
        showUpdateArrow: false,
        weightLabel: fmt(W0, 2),
        weightStatus: 'waiting',
        moments: { showM: true, showV: true, showMHat: true, showVHat: true, highlight: 'vHat' },
      },
      narration:
        `√v̂ = √${fmt(V_HAT, 2)} ≈ ${fmt(SQRT_V_HAT, 4)} — duży dzielnik, bo gradienty w ostatnich krokach były ` +
        `stosunkowo duże (v̂ wysokie). Iloraz m̂/(√v̂+ε) = ${fmt(M_HAT, 4)}/${fmt(SQRT_V_HAT, 4)} ≈ ` +
        `${fmt(ADAM_RATIO, 4)}. Adam "hamuje" krok, gdy gradienty były duże — w przeciwieństwie do SGD, które ` +
        'zawsze mnoży surowy gradient przez stałe η.',
      caption: 'Skalowanie przez √v̂',
    },
    {
      state: {
        formulas: [
          { note: 'aktualizacja:', math: String.raw`w \leftarrow ${fmt(W0, 2)} - ${fmt(ETA, 2)}\cdot ${fmt(ADAM_RATIO, 4)} = ${fmt(W_ADAM, 4)}` },
        ],
        showGradient: true,
        showUpdateArrow: true,
        weightLabel: `${fmt(W0, 2)}→${fmt(W_ADAM, 4)}`,
        weightStatus: 'active',
        stepBadge: `Δw=${fmt(STEP_ADAM, 4)}`,
        moments: { showM: true, showV: true, showMHat: true, showVHat: true },
      },
      narration:
        `Pełny krok Adam: w = ${fmt(W0, 2)} - ${fmt(ETA, 2)}·${fmt(ADAM_RATIO, 4)} = ${fmt(W_ADAM, 4)}. ` +
        `Efektywna zmiana Δw = ${fmt(STEP_ADAM, 4)}. Porównaj z SGD z tego samego przykładu: Δw_SGD = ` +
        `${fmt(STEP_SGD, 4)} — Adam w tym kroku idzie ~${(STEP_SGD / STEP_ADAM).toFixed(1)}× OSTROŻNIEJ, bo √v̂ ` +
        'było duże. Gdyby gradienty były małe i stabilne, v̂ byłoby niskie i Adam mógłby iść odważniej niż SGD.',
      caption: `w = ${fmt(W_ADAM, 4)}`,
    },
    {
      state: {
        formulas: [
          { note: 'porównanie kroków:', math: String.raw`\Delta w_{\text{SGD}} = ${fmt(STEP_SGD, 4)},\quad \Delta w_{\text{Adam}} = ${fmt(STEP_ADAM, 4)}` },
        ],
        showGradient: true,
        showUpdateArrow: true,
        weightLabel: fmt(W_ADAM, 4),
        weightStatus: 'coordinator',
        compareSgd: true,
        moments: { showM: true, showV: true, showMHat: true, showVHat: true },
      },
      narration:
        `Bezpośrednie porównanie na tym samym g_t=${fmt(G, 2)}: SGD zmienia wagę o ${fmt(STEP_SGD, 4)}, Adam o ` +
        `${fmt(STEP_ADAM, 4)}. Adam nie zastępuje η jednym magicznym liczbą — łączy globalne η z adaptacją ` +
        'per-parametr (przez √v̂) i wygładzeniem kierunku (przez m̂). Na egzaminie: poprawna odpowiedź to ' +
        '"kontroluje i automatycznie adaptuje współczynniki prędkości uczenia" — NIE inicjalizacja wag, NIE ' +
        'regularyzacja struktury, NIE kontrola dropoutu.',
      caption: 'Adam vs SGD',
    },
    {
      state: {
        formulas: [
          { note: 'podsumowanie wzorów Adam:', math: String.raw`m_t = \beta_1 m_{t-1}+(1-\beta_1)g_t,\; v_t = \beta_2 v_{t-1}+(1-\beta_2)g_t^2` },
          { math: String.raw`\hat m_t = \frac{m_t}{1-\beta_1^t},\; \hat v_t = \frac{v_t}{1-\beta_2^t},\; w \leftarrow w - \eta\frac{\hat m_t}{\sqrt{\hat v_t}+\varepsilon}` },
        ],
        showGradient: true,
        showUpdateArrow: true,
        weightLabel: fmt(W_ADAM, 4),
        weightStatus: 'elected',
        compareSgd: true,
        moments: { showM: true, showV: true, showMHat: true, showVHat: true },
      },
      narration:
        'Pełny cykl Adam na jednej wadze: (1) policz gradient g_t z backprop; (2) zaktualizuj m_t — wygładzony ' +
        'kierunek (momentum); (3) zaktualizuj v_t — skala z kwadratów gradientów (RMSprop); (4) skoryguj bias ' +
        'na wczesnych krokach; (5) zaktualizuj wagę z adaptacyjnym krokiem η·m̂/(√v̂+ε). W praktyce ten cykl ' +
        'powtarza się dla KAŻDEJ wagi osobno, co daje per-parametr learning rate — i dlatego Adam jest domyślnym ' +
        'optymalizatorem w większości treningów głębokich sieci.',
      caption: 'Podsumowanie Adam',
    },
  ];
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
const theory = (
  <div>
    <h3>Adam — Adaptive Moment Estimation</h3>
    <p>
      Adam (Kingma &amp; Ba, 2015) to optymalizator łączący dwie wcześniejsze idee: momentum (wygładzanie
      gradientów — moment pierwszego rzędu) i RMSprop (skalowanie kroku względem wielkości ostatnich
      gradientów — moment drugiego rzędu). Na egzaminie pojawia się dwukrotnie (exam1 Q2, exam3 Q9) —
      warto znać nie tylko nazwy, ale mechanikę krok po kroku.
    </p>

    <h3>1. SGD jako punkt odniesienia</h3>
    <Tex math="w \leftarrow w - \eta \cdot g_t" block />
    <p>
      Spadek gradientu (SGD) odejmuje od wagi gradient pomnożony przez jeden globalny współczynnik uczenia{' '}
      <Tex math="\eta" />. Prosty, ale: jeden <Tex math="\eta" /> dla wszystkich parametrów, brak pamięci
      poprzednich gradientów (brak momentum), brak adaptacji do skali gradientów.
    </p>

    <h3>2. Moment pierwszego rzędu (momentum)</h3>
    <Tex math="m_t = \beta_1 m_{t-1} + (1-\beta_1)\,g_t" block />
    <p>
      Wykładnicza średnia ruchoma gradientów (<Tex math="\beta_1 \approx 0.9" />). Wygładza szum
      minibatchy i redukuje oscylacje — „pamięta" kierunek z poprzednich kroków.
    </p>

    <h3>3. Moment drugiego rzędu (RMSprop-like)</h3>
    <Tex math="v_t = \beta_2 v_{t-1} + (1-\beta_2)\,g_t^2" block />
    <p>
      Wykładnicza średnia KWADRATÓW gradientów (<Tex math="\beta_2 \approx 0.999" />). Śledzi wielkość
      (nie kierunek) ostatnich gradientów — parametry z dużymi gradientami dostaną mniejszy efektywny krok.
    </p>

    <h3>4. Korekta biasu</h3>
    <Tex math="\hat m_t = \frac{m_t}{1-\beta_1^t},\quad \hat v_t = \frac{v_t}{1-\beta_2^t}" block />
    <p>
      Na początku treningu <Tex math="m_0 = 0" /> i <Tex math="v_0 = 0" />, więc wczesne estymaty są
      systematycznie zaniżone. Dzielenie przez <Tex math="1-\beta^t" /> (malejące do 1 wraz z{' '}
      <Tex math="t" />) kompensuje to na pierwszych krokach.
    </p>

    <h3>5. Reguła aktualizacji Adam</h3>
    <Tex math="w \leftarrow w - \eta \cdot \frac{\hat m_t}{\sqrt{\hat v_t} + \varepsilon}" block />
    <p>
      Efektywny krok per-parametr: <Tex math="\eta \cdot \hat m_t / (\sqrt{\hat v_t} + \varepsilon)" />.
      Kierunek z wygładzonego gradientu (m̂), wielkość skalowana przez pierwiastek z wariancji gradientów
      (√v̂). Małe <Tex math="\varepsilon" /> (np. <Tex math="10^{-8}" />) zapobiega dzieleniu przez zero.
    </p>

    <h3>Błędne przekonania (egzamin)</h3>
    <ul>
      <li>
        <strong>Adam ≠ inicjalizacja wag</strong> (exam1 g) — Adam aktualizuje wagi PODCZAS treningu, nie
        ustawia ich wartości początkowych.
      </li>
      <li>
        <strong>Adam ≠ regularyzacja / dropout</strong> (exam3 c) — Adam nie kontroluje dropoutu ani
        struktury sieci; to osobne techniki regularyzacji.
      </li>
      <li>
        <strong>Poprawna odpowiedź</strong> (exam1 e, exam3 a): Adam automatycznie adaptuje efektywną
        prędkość uczenia per-parametr, normalizując przez wariancję gradientów i wygładzając kierunek
        aktualizacji.
      </li>
    </ul>

    <h3>Złożoność</h3>
    <p>
      Na każdy parametr i każdy krok: O(1) — kilka operacji arytmetycznych (aktualizacja m, v, korekta,
      aktualizacja w). Łącznie O(P) na krok, gdzie P to liczba parametrów — taki sam rząd wielkości co SGD,
      z niewielkim narzutem stałym.
    </p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: '09',
    slug: '09-adam-optimizer',
    title: 'Adam: momenty, korekta biasu i adaptacyjny learning rate',
    category: 'sieci-neuronowe-uwaga',
    summary:
      'Jeden krok aktualizacji jednej wagi z konkretnymi liczbami: SGD jako baseline, moment pierwszy ' +
      '(momentum), moment drugi (RMSprop), korekta biasu i pełna reguła Adam — z porównaniem efektywnego kroku.',
  },

  theory,

  scenarios: [
    {
      id: 'sgd-baseline',
      title: '1. SGD — punkt odniesienia',
      description: 'Prosty spadek gradientu w ← w − η·g na konkretnych liczbach i jego ograniczenia.',
      build: buildSgdSteps,
      render: (state) => renderBase('SGD: prosty spadek gradientu', state),
    },
    {
      id: 'moment-pierwszy',
      title: '2. Moment pierwszy (momentum)',
      description: 'Wykładnicza średnia ruchoma gradientów: m_t = β₁·m_{t-1} + (1−β₁)·g_t.',
      build: buildMoment1Steps,
      render: (state) => renderBase('Moment pierwszy: wygładzanie gradientów', state),
    },
    {
      id: 'moment-drugi',
      title: '3. Moment drugi (RMSprop)',
      description: 'Wykładnicza średnia kwadratów gradientów: v_t = β₂·v_{t-1} + (1−β₂)·g_t².',
      build: buildMoment2Steps,
      render: (state) => renderBase('Moment drugi: skala gradientów', state),
    },
    {
      id: 'korekta-biasu',
      title: '4. Korekta biasu',
      description: 'Dlaczego m̂_t = m_t/(1−β₁^t) i v̂_t = v_t/(1−β₂^t) są potrzebne na początku treningu.',
      build: buildBiasSteps,
      render: (state) => renderBase('Korekta biasu: rozgrzewanie estymat', state),
    },
    {
      id: 'aktualizacja-adam',
      title: '5. Aktualizacja Adam',
      description: 'Pełna reguła w ← w − η·m̂/(√v̂+ε) i porównanie efektywnego kroku z SGD.',
      build: buildAdamSteps,
      render: (state) => renderBase('Adam: adaptacyjny krok aktualizacji', state),
    },
  ],
};

export default module;

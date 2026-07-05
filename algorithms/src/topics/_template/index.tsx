/**
 * SZABLON TEMATU — INSTRUKCJA (usuń ten blok z finalnego pliku)
 * ─────────────────────────────────────────────────────────────
 * 1. Skopiuj CAŁY ten katalog `_template/` do nowego katalogu:
 *      src/topics/NN-twoj-slug/      np. 09-synchronizacja-czasu/
 * 2. Wypełnij `meta` (id, slug, title, category, summary).
 * 3. Napisz `theory` — statyczny tekst/HTML po polsku, wzory przez <Tex>.
 * 4. Zaimplementuj jeden lub więcej Scenario:
 *      - `build()` zwraca tablicę Step[] (każdy = jeden krok animacji)
 *      - `render(state, prev)` rysuje SVG dla danego stanu
 * 5. NIE modyfikuj src/sim/ ani src/topics/registry.ts — temat jest
 *    auto-wykrywany przez import.meta.glob.
 * 6. Uruchom `npm run dev` i sprawdź animację w przeglądarce.
 *
 * Przeczytaj AGENTS.md w katalogu algorithms/ — pełna dokumentacja API.
 */

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { ProcessNode } from '../../sim/primitives/ProcessNode';
import { MessageArrow } from '../../sim/primitives/MessageArrow';
import { Lifeline } from '../../sim/primitives/Lifeline';
import { ClockBadge } from '../../sim/primitives/ClockBadge';
import { StateBadge } from '../../sim/primitives/StateBadge';
import { GridNode } from '../../sim/primitives/GridNode';
import { GridLink } from '../../sim/primitives/GridLink';
import { Legend } from '../../sim/primitives/Legend';

// ─── TYP STANU ───────────────────────────────────────────────────────────────
// Definiuj per-scenariusz. Musi być serializowalny (plain object).
// Każdy krok animacji = jeden pełny snapshot tego stanu.
interface MyState {
  phase: 'init' | 'step1' | 'step2' | 'done';
  nodeStatus: 'idle' | 'active' | 'waiting';
  showArrow: boolean;
}

// ─── KROKI SCENARIUSZA ────────────────────────────────────────────────────────
function buildSteps(): Step<MyState>[] {
  return [
    {
      state: { phase: 'init', nodeStatus: 'idle', showArrow: false },
      narration: 'Stan początkowy — opis krok po kroku po polsku, co się dzieje i dlaczego.',
      caption: 'Start',
    },
    {
      state: { phase: 'step1', nodeStatus: 'active', showArrow: false },
      narration: 'Drugi krok — wyjaśnij mechanizm, nie tylko fakt. Dlaczego węzeł stał się aktywny?',
      caption: 'Aktywacja',
    },
    {
      state: { phase: 'step2', nodeStatus: 'waiting', showArrow: true },
      narration: 'Trzeci krok — komunikat leci. Wyjaśnij, co oznacza strzałka i co dzieje się po obu stronach.',
      caption: 'Wysyłanie',
    },
    {
      state: { phase: 'done', nodeStatus: 'idle', showArrow: false },
      narration: 'Podsumowanie scenariusza — jakie wnioski wyciągamy? Co gwarantuje algorytm?',
      caption: 'Koniec',
    },
  ];
}

// ─── RENDEROWANIE SVG ─────────────────────────────────────────────────────────
// stage: 700×460, (0,0) = lewy górny róg
// Framer Motion animuje zmiany: motion.circle/rect/line z `animate={{ ... }}`
// AnimatePresence zarządza wchodzeniem/wychodzeniem elementów
function renderScene(state: MyState, _prev?: MyState): React.ReactNode {
  return (
    <>
      {/* Przykładowy węzeł */}
      <ProcessNode x={200} y={200} label="P1" status={state.nodeStatus} sublabel="Węzeł 1" />
      <ProcessNode x={500} y={200} label="P2" status="idle" sublabel="Węzeł 2" />

      {/* Strzałka — pojawia się przez AnimatePresence */}
      <MessageArrow
        id="msg-1"
        x1={228} y1={200}
        x2={472} y2={200}
        label="msg"
        variant="normal"
        visible={state.showArrow}
      />

      {/* Legenda */}
      <Legend
        x={10} y={10}
        items={[
          { color: '#3b82f6', label: 'Aktywny' },
          { color: '#64748b', label: 'Bezczynny' },
          { color: '#f59e0b', label: 'Czeka' },
        ]}
      />
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────
// Statyczne wyjaśnienie tematu. Wyświetlane obok animacji w panelu "Teoria".
// Używaj <Tex math="..." /> dla wzorów LaTeX (KaTeX).
const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Tutaj wpisz krótkie, zwięzłe wyjaśnienie czego dotyczy temat.
      Co to jest, po co, w jakim kontekście się stosuje.
    </p>

    <h3>Kluczowe pojęcia</h3>
    <ul>
      <li><strong>Pojęcie 1</strong> — wyjaśnienie.</li>
      <li><strong>Pojęcie 2</strong> — wyjaśnienie.</li>
    </ul>

    <h3>Wzory</h3>
    <p>
      Offset zegara (Cristian): <Tex math="t_{offset} = \frac{(T_4 - T_1) - (T_3 - T_2)}{2}" />
    </p>
    <Tex
      math="\text{RTT} = T_4 - T_1"
      block
    />

    <h3>Złożoność</h3>
    <ul>
      <li>Komunikaty: <Tex math="O(n)" /></li>
      <li>Czas: <Tex math="O(\log n)" /></li>
    </ul>

    <h3>Gwarancje</h3>
    <p>Co algorytm gwarantuje, a czego nie. Warunki poprawności.</p>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────
const module: TopicModule = {
  meta: {
    id: 'NN',                          // ← numer z numeracji skryptu, np. '09'
    slug: 'NN-twoj-slug',              // ← musi pasować do nazwy katalogu!
    title: 'Tytuł tematu po polsku',
    category: 'przeszukiwanie-gry',    // ← 'przeszukiwanie-gry' | 'csp-logika-planowanie' | 'uczenie-klasyczne' | 'sieci-neuronowe-uwaga' | 'rl-llm-rag'
    summary: 'Krótki opis (1–2 zdania) widoczny na stronie głównej.',
  },

  theory,

  scenarios: [
    {
      id: 'scenariusz-glowny',
      title: 'Scenariusz główny',
      description: 'Opcjonalny opis wariantu — wyświetlany pod zakładkami.',
      build: buildSteps,
      render: renderScene,
    },
    // Dodaj kolejne scenariusze jeśli temat ma warianty (np. Cristian vs Berkeley):
    // {
    //   id: 'wariant-2',
    //   title: 'Wariant 2',
    //   build: buildSteps2,
    //   render: renderScene2,
    // },
  ],
};

export default module;

// Nieużywane importy — usuń te których nie potrzebujesz:
void AnimatePresence;
void motion;
void Tex;
void Lifeline;
void ClockBadge;
void StateBadge;
void GridNode;
void GridLink;
void Legend;

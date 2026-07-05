import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/** Kolor domeny w problemie kolorowania mapy (CSP). */
export type CSPColor = 'czerwony' | 'zielony' | 'niebieski';

export const CSP_ALL_COLORS: CSPColor[] = ['czerwony', 'zielony', 'niebieski'];

export const CSP_COLOR_HEX: Record<CSPColor, string> = {
  czerwony: '#ef4444',
  zielony: '#22c55e',
  niebieski: '#3b82f6',
};

export type CSPNodeStatus =
  | 'idle'      // nietknięty w tym kroku
  | 'active'    // właśnie przetwarzany / właśnie zmieniony w tym kroku
  | 'assigned'  // ma już przypisaną wartość (kolor)
  | 'failed'    // dziedzina jest pusta — zmienna nie ma żadnej legalnej wartości
  | 'removed';  // węzeł "wycięty" z grafu (np. po warunkowaniu w redukcji do drzewa)

const STATUS_RING: Record<CSPNodeStatus, string> = {
  idle: '#94a3b8',
  active: '#1d4ed8',
  assigned: '#0f172a',
  failed: '#b91c1c',
  removed: '#cbd5e1',
};

interface Props {
  x: number;
  y: number;
  id: string;
  /** Aktualna dziedzina (pozostałe legalne wartości) — renderowana jako rząd kolorowych kropek. */
  domain: CSPColor[];
  /** Jeśli zmienna jest już związana z wartością. */
  assigned?: CSPColor;
  status?: CSPNodeStatus;
  r?: number;
}

/**
 * Węzeł zmiennej CSP (np. region na mapie kolorowania grafu ograniczeń).
 * Pokazuje trzy rzeczy jednocześnie:
 *  - nazwę zmiennej (etykieta w środku),
 *  - aktualną dziedzinę jako rząd małych kolorowych kropek w STAŁYCH pozycjach
 *    (jedna pozycja na kolor z pełnej palety) — gdy wartość znika z dziedziny,
 *    jej kropka znika z animacją (AnimatePresence), więc kurczenie się dziedziny
 *    jest wizualnie oczywiste,
 *  - przypisany kolor, jeśli zmienna jest już związana z wartością (wypełnienie
 *    węzła tym kolorem + podpis "= kolor" pod spodem).
 * Pusta dziedzina (status 'failed') jest pokazana jawnym symbolem ∅.
 */
export function CSPVariableNode({ x, y, id, domain, assigned, status = 'idle', r = 24 }: Props) {
  const ring = STATUS_RING[status];
  const isEmpty = !assigned && domain.length === 0;
  const fill = assigned
    ? CSP_COLOR_HEX[assigned]
    : isEmpty
      ? '#fee2e2'
      : status === 'removed'
        ? '#f1f5f9'
        : '#f8fafc';
  const opacity = status === 'removed' ? 0.4 : 1;

  return (
    <g opacity={opacity}>
      <motion.circle
        cx={x}
        cy={y}
        r={r}
        animate={{ fill, stroke: ring }}
        transition={{ duration: 0.35 }}
        strokeWidth={status === 'active' ? 3.5 : status === 'failed' ? 3 : 2}
        strokeDasharray={status === 'failed' || status === 'removed' ? '4,3' : undefined}
      />
      <text
        x={x}
        y={y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={12}
        fontWeight="bold"
        fill={assigned ? 'white' : '#0f172a'}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {id}
      </text>

      {isEmpty && (
        <text
          x={x}
          y={y + r + 15}
          textAnchor="middle"
          fontSize={12}
          fontWeight="bold"
          fill="#b91c1c"
          style={{ userSelect: 'none' }}
        >
          ∅ brak koloru!
        </text>
      )}

      {!assigned && !isEmpty && status !== 'removed' && (
        <AnimatePresence>
          {CSP_ALL_COLORS.filter((c) => domain.includes(c)).map((c) => {
            const idx = CSP_ALL_COLORS.indexOf(c);
            const dx = (idx - 1) * 14;
            return (
              <motion.circle
                key={c}
                cx={x + dx}
                cy={y + r + 13}
                r={5}
                fill={CSP_COLOR_HEX[c]}
                stroke="#1e293b"
                strokeWidth={1}
                initial={{ opacity: 0, scale: 0.2 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.2 }}
                transition={{ duration: 0.3 }}
              />
            );
          })}
        </AnimatePresence>
      )}

      {assigned && (
        <text
          x={x}
          y={y + r + 14}
          textAnchor="middle"
          fontSize={9.5}
          fill="#334155"
          style={{ userSelect: 'none' }}
        >
          {`= ${assigned}`}
        </text>
      )}
    </g>
  );
}

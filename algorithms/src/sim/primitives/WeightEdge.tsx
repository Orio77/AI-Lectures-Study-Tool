import React from 'react';
import { motion } from 'framer-motion';

export type EdgeDirection = 'forward' | 'backward';

interface Props {
  x1: number; y1: number;
  x2: number; y2: number;
  /** 'forward' = przepływ danych w przód (ciągła linia), 'backward' = przepływ gradientu
   *  wstecz podczas propagacji wstecznej (przerywana, czerwona linia). */
  direction?: EdgeDirection;
  /** Podświetlenie — krawędź aktualnie "niosąca" wartość w tym kroku animacji. */
  active?: boolean;
  /** Tekst etykiety (np. wartość wagi "w=0.50" albo gradientu "∂L/∂w=-0.19"). */
  label?: string;
  /** Pozycja etykiety wzdłuż odcinka, 0=start, 1=koniec, domyślnie 0.5 (środek). Przydatne
   *  do rozsuwania etykiet, gdy kilka krawędzi krzyżuje się w jednym miejscu. */
  labelT?: number;
  /** Przesunięcie etykiety w px prostopadle do odcinka (unikanie nakładania z linią/inną etykietą). */
  labelOffset?: number;
}

/**
 * Krawędź wagi między dwoma węzłami sieci neuronowej. Rozróżnia wizualnie kierunek
 * przepływu: 'forward' (przejście w przód, niosące dane/aktywacje) vs 'backward'
 * (propagacja wsteczna, niosąca gradient błędu) — to jest kluczowe rozróżnienie
 * wizualne dla scenariusza backpropagation.
 */
export function WeightEdge({
  x1, y1, x2, y2,
  direction = 'forward',
  active = false,
  label,
  labelT = 0.5,
  labelOffset = 0,
}: Props) {
  const isBackward = direction === 'backward';
  const stroke = isBackward
    ? (active ? '#dc2626' : '#fca5a5')
    : (active ? '#1e293b' : '#94a3b8');
  const strokeWidth = active ? 2.5 : 1.5;
  const dash = isBackward ? '6,4' : undefined;

  const lx0 = x1 + (x2 - x1) * labelT;
  const ly0 = y1 + (y2 - y1) * labelT;
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const lx = lx0 + nx * labelOffset;
  const ly = ly0 + ny * labelOffset;

  return (
    <g>
      <motion.line
        x1={x1} y1={y1} x2={x2} y2={y2}
        strokeDasharray={dash}
        animate={{ stroke, strokeWidth }}
        transition={{ duration: 0.3 }}
      />
      {label !== undefined && (
        <text
          x={lx} y={ly}
          textAnchor="middle"
          fontSize={10}
          fontWeight={active ? 'bold' : 'normal'}
          fill={isBackward ? '#b91c1c' : '#334155'}
          style={{ pointerEvents: 'none' }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

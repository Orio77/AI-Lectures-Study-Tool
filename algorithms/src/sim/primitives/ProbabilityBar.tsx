import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  x: number;
  y: number;
  width: number;
  height?: number;
  /** Wartość 0..1 — jeśli podasz coś <0.004, belka i tak dostanie minimalny widoczny pasek "prawie zero". */
  value: number;
  label: string;
  /** Tekst wartości pokazany z prawej strony belki (np. "0.032" albo "0" albo "0.00031"). Domyślnie value.toFixed(3). */
  valueLabel?: string;
  color?: string;
  /** Gdy true, belka jest rysowana jako DOKŁADNIE zero (czerwona, przekreślona) — do problemu zerowego prawdopodobieństwa. */
  isZero?: boolean;
  /** Gdy true, podświetla belkę jako aktualnie liczoną/ważną w tym kroku. */
  highlight?: boolean;
}

/**
 * Pozioma belka prawdopodobieństwa — długość = wartość (0..1) przeskalowana do `width`.
 * Używana do wizualizacji P(cj), P(w|cj), posterior, itd. w Naiwnym Bayesie.
 * Skala jest CELOWO nieliniowa (sqrt) tylko dla bardzo małych wartości blisko zera, żeby
 * "prawie zero, ale nie zero" (po wygładzeniu Laplace'a) był odróżnialny od "dokładnie zero"
 * (isZero=true) — bez tego obie sytuacje wyglądałyby identycznie jak niewidoczna kreska.
 */
export function ProbabilityBar({
  x,
  y,
  width,
  height = 18,
  value,
  label,
  valueLabel,
  color = '#3b82f6',
  isZero = false,
  highlight = false,
}: Props) {
  const clamped = Math.max(0, Math.min(1, value));
  // Minimalny widoczny "ślad" dla bardzo małych, ale niezerowych wartości (żeby było widać,
  // że to NIE jest to samo co isZero) — czysto wizualny zabieg, nie zmienia opisanej wartości.
  const MIN_VISIBLE = 0.02;
  const barFrac = isZero ? 0 : Math.max(clamped, clamped > 0 ? MIN_VISIBLE : 0);
  const barWidth = barFrac * width;
  const fill = isZero ? '#ef4444' : color;
  const shownValue = valueLabel ?? (isZero ? '0' : value.toFixed(3));

  return (
    <g>
      <text x={x} y={y - 6} fontSize={11} fill="#334155" fontWeight={highlight ? 'bold' : 'normal'}>
        {label}
      </text>
      <rect
        x={x} y={y} width={width} height={height} rx={3}
        fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1}
      />
      <motion.rect
        x={x} y={y} height={height} rx={3}
        animate={{ width: barWidth, fill }}
        transition={{ duration: 0.4 }}
        stroke={highlight ? '#1d4ed8' : undefined}
        strokeWidth={highlight ? 2 : 0}
      />
      {isZero && (
        <line
          x1={x} y1={y + height / 2} x2={x + Math.max(width, 40)} y2={y + height / 2}
          stroke="#7f1d1d" strokeWidth={1.5} strokeDasharray="3,3" opacity={0.8}
        />
      )}
      <text
        x={x + width + 8} y={y + height / 2 + 4}
        fontSize={11} fontWeight={isZero ? 'bold' : 'normal'}
        fill={isZero ? '#b91c1c' : '#0f172a'}
      >
        {shownValue}
      </text>
    </g>
  );
}

import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  x: number;
  y: number;
  size: number;
  weight: number;       // 0..1 — intensywność koloru (waga uwagi po softmax)
  label?: string;       // opcjonalny tekst w komórce (np. wartość wagi "0.62")
  highlight?: boolean;  // pogrubiona ramka — np. aktualnie liczona komórka
  hue?: 'blue' | 'violet' | 'amber' | 'emerald'; // paleta dla różnych głów uwagi
}

const HUES: Record<NonNullable<Props['hue']>, [number, number, number]> = {
  blue: [59, 130, 246],
  violet: [139, 92, 246],
  amber: [245, 158, 11],
  emerald: [16, 185, 129],
};

/**
 * Komórka macierzy uwagi — kolor tła ∝ waga (0..1) po softmax.
 * Używane do heatmapy: wiersz = query, kolumna = key, wartość = waga uwagi.
 */
export function AttentionMatrixCell({ x, y, size, weight, label, highlight = false, hue = 'blue' }: Props) {
  const [r, g, b] = HUES[hue];
  const clamped = Math.max(0, Math.min(1, weight));
  const fill = `rgba(${r}, ${g}, ${b}, ${0.08 + clamped * 0.82})`;
  const textColor = clamped > 0.55 ? 'white' : '#1e293b';
  return (
    <g>
      <motion.rect
        x={x} y={y} width={size} height={size}
        rx={4}
        animate={{ fill, strokeWidth: highlight ? 2.5 : 1 }}
        transition={{ duration: 0.4 }}
        stroke={highlight ? '#0f172a' : '#cbd5e1'}
      />
      {label !== undefined && (
        <text
          x={x + size / 2} y={y + size / 2 + 1}
          textAnchor="middle" dominantBaseline="middle"
          fontSize={Math.max(9, size * 0.22)}
          fontWeight={highlight ? 'bold' : 'normal'}
          fill={textColor}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

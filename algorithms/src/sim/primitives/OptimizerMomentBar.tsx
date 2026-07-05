import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  x: number;
  y: number;
  width: number;
  height?: number;
  /** Wartość do pokazania na belce (skalowana względem maxValue). */
  value: number;
  maxValue: number;
  label: string;
  valueLabel: string;
  color?: string;
  highlight?: boolean;
}

/** Pozioma belka dla bieżących estymat optymalizatora (m, v, m̂, v̂). */
export function OptimizerMomentBar({
  x,
  y,
  width,
  height = 16,
  value,
  maxValue,
  label,
  valueLabel,
  color = '#3b82f6',
  highlight = false,
}: Props) {
  const frac = maxValue > 0 ? Math.min(1, Math.max(0, value / maxValue)) : 0;
  const barWidth = frac * width;

  return (
    <g>
      <text x={x} y={y - 5} fontSize={10.5} fill="#334155" fontWeight={highlight ? 'bold' : 'normal'}>
        {label}
      </text>
      <rect
        x={x} y={y} width={width} height={height} rx={3}
        fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1}
      />
      <motion.rect
        x={x} y={y} height={height} rx={3}
        animate={{ width: barWidth, fill: color }}
        transition={{ duration: 0.4 }}
        stroke={highlight ? '#1d4ed8' : undefined}
        strokeWidth={highlight ? 2 : 0}
      />
      <text
        x={x + width + 6} y={y + height / 2 + 4}
        fontSize={10.5} fontWeight={highlight ? 'bold' : 'normal'}
        fill="#0f172a"
      >
        {valueLabel}
      </text>
    </g>
  );
}

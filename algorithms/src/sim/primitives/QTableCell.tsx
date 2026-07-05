import React from 'react';
import { motion } from 'framer-motion';

export type QArrowDir = 'U' | 'D' | 'L' | 'R';

interface Props {
  x: number;
  y: number;
  width?: number;
  height?: number;
  value: number;
  label?: string;
  highlight?: boolean;
  changed?: boolean;
  best?: boolean;
  showArrow?: boolean;
  arrowDir?: QArrowDir;
}

const ARROW_PATH: Record<QArrowDir, string> = {
  U: 'M0,-6 L4,0 L-4,0 Z',
  D: 'M0,6 L4,0 L-4,0 Z',
  L: 'M-6,0 L0,-4 L0,4 Z',
  R: 'M6,0 L0,-4 L0,4 Z',
};

function fmtQ(v: number): string {
  if (Math.abs(v) < 0.005) return '0';
  return v.toFixed(2).replace(/\.?0+$/, (m) => (m === '.' ? '' : m));
}

/**
 * Komórka tabeli Q(s,a) — wartość akcji w stanie, opcjonalna strzałka najlepszej akcji.
 */
export function QTableCell({
  x,
  y,
  width = 46,
  height = 34,
  value,
  label,
  highlight = false,
  changed = false,
  best = false,
  showArrow = false,
  arrowDir = 'U',
}: Props) {
  const fill = changed ? '#fef3c7' : best ? '#d1fae5' : highlight ? '#dbeafe' : '#f8fafc';
  const stroke = highlight ? '#1d4ed8' : best ? '#059669' : changed ? '#d97706' : '#cbd5e1';

  return (
    <g>
      <motion.rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        animate={{ fill, strokeWidth: highlight || best ? 2 : 1 }}
        transition={{ duration: 0.35 }}
        stroke={stroke}
      />
      {label && (
        <text
          x={x + width / 2}
          y={y + 10}
          textAnchor="middle"
          fontSize={9}
          fill="#64748b"
          style={{ userSelect: 'none' }}
        >
          {label}
        </text>
      )}
      <text
        x={x + width / 2}
        y={y + (label ? 22 : height / 2 + 1)}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={11}
        fontWeight={highlight || changed || best ? 'bold' : 'normal'}
        fill="#0f172a"
        style={{ userSelect: 'none' }}
      >
        {fmtQ(value)}
      </text>
      {showArrow && arrowDir && (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transform={`translate(${x + width / 2}, ${y + height + 8})`}
        >
          <path d={ARROW_PATH[arrowDir]} fill="#059669" />
        </motion.g>
      )}
    </g>
  );
}

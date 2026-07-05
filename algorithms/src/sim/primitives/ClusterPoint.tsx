import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  x: number;
  y: number;
  label: string;
  /** Kolor wypełnienia — zwykle kolor przypisany klastrowi. */
  color?: string;
  r?: number;
  /** Podświetlenie jako najbliższa para / aktywny punkt. */
  highlight?: boolean;
  /** Przyciągnięcie do innego punktu (linia łącząca przy scalaniu). */
  mergeTo?: { x: number; y: number };
}

const CLUSTER_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

export function clusterColor(index: number): string {
  return CLUSTER_COLORS[index % CLUSTER_COLORS.length];
}

/** Punkt danych na wykresie rozrzutu — używany w grupowaniu hierarchicznym. */
export function ClusterPoint({
  x,
  y,
  label,
  color = '#3b82f6',
  r = 14,
  highlight = false,
  mergeTo,
}: Props) {
  return (
    <g>
      {mergeTo && (
        <motion.line
          x1={x} y1={y} x2={mergeTo.x} y2={mergeTo.y}
          stroke="#f59e0b"
          strokeWidth={highlight ? 2.5 : 1.5}
          strokeDasharray="4,3"
          animate={{ opacity: highlight ? 1 : 0.6 }}
          transition={{ duration: 0.3 }}
        />
      )}
      <motion.circle
        cx={x} cy={y} r={r}
        animate={{
          fill: color,
          stroke: highlight ? '#0f172a' : '#1e293b',
          strokeWidth: highlight ? 3 : 1.5,
        }}
        transition={{ duration: 0.3 }}
      />
      <text
        x={x} y={y + 1}
        textAnchor="middle" dominantBaseline="middle"
        fontSize={11} fontWeight="bold" fill="white"
        style={{ userSelect: 'none', pointerEvents: 'none' }}
      >
        {label}
      </text>
    </g>
  );
}

import React from 'react';
import { motion } from 'framer-motion';

export type StateVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'active';

const COLORS: Record<StateVariant, { bg: string; stroke: string; text: string }> = {
  default: { bg: '#f1f5f9', stroke: '#94a3b8', text: '#334155' },
  success: { bg: '#dcfce7', stroke: '#86efac', text: '#166534' },
  warning: { bg: '#fef9c3', stroke: '#fde047', text: '#854d0e' },
  error:   { bg: '#fee2e2', stroke: '#fca5a5', text: '#991b1b' },
  info:    { bg: '#dbeafe', stroke: '#93c5fd', text: '#1e40af' },
  active:  { bg: '#ede9fe', stroke: '#c4b5fd', text: '#5b21b6' },
};

interface Props {
  x: number;
  y: number;
  label: string;
  variant?: StateVariant;
  width?: number;
}

/** Etykieta stanu procesu (np. fazy 2PC: GOTOWOŚĆ, OCZEKIWANIE, ZATWIERDZENIE). */
export function StateBadge({ x, y, label, variant = 'default', width = 96 }: Props) {
  const { bg, stroke, text } = COLORS[variant];
  return (
    <g>
      <motion.rect
        x={x - width / 2} y={y - 14} width={width} height={28} rx={6}
        animate={{ fill: bg }}
        transition={{ duration: 0.3 }}
        stroke={stroke} strokeWidth={1.5}
      />
      <text
        x={x} y={y + 1}
        textAnchor="middle" dominantBaseline="middle"
        fontSize={11} fontWeight="bold" fill={text}
      >
        {label}
      </text>
    </g>
  );
}

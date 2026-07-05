import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  x1: number; y1: number;
  x2: number; y2: number;
  active?: boolean;
  label?: string;
}

/** Krawędź między węzłami topologii sieciowej. */
export function GridLink({ x1, y1, x2, y2, active, label }: Props) {
  const stroke = active ? '#3b82f6' : '#cbd5e1';
  const sw = active ? 3 : 1.5;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  return (
    <g>
      <motion.line
        x1={x1} y1={y1} x2={x2} y2={y2}
        animate={{ stroke, strokeWidth: sw }}
        transition={{ duration: 0.3 }}
      />
      {label && (
        <text x={mx} y={my - 6} textAnchor="middle" fontSize={10} fill="#64748b">
          {label}
        </text>
      )}
    </g>
  );
}

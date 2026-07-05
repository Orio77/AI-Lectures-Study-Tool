import React from 'react';
import { motion } from 'framer-motion';

export type ProofNodeStatus = 'pending' | 'active' | 'proved' | 'failed';

const STATUS_FILL: Record<ProofNodeStatus, string> = {
  pending: '#e2e8f0',
  active: '#3b82f6',
  proved: '#22c55e',
  failed: '#ef4444',
};

const STATUS_TEXT: Record<ProofNodeStatus, string> = {
  pending: '#475569',
  active: '#ffffff',
  proved: '#ffffff',
  failed: '#ffffff',
};

interface Props {
  x: number;
  y: number;
  label: string;
  status: ProofNodeStatus;
  sublabel?: string;
  r?: number;
}

/** Węzeł drzewa dowodu / stosu podcelów w backward chaining. */
export function ProofTreeNode({ x, y, label, status, sublabel, r = 24 }: Props) {
  return (
    <g>
      <motion.circle
        cx={x}
        cy={y}
        r={r}
        animate={{ fill: STATUS_FILL[status] }}
        stroke="#1e293b"
        strokeWidth={status === 'active' ? 2.5 : 1.5}
        transition={{ duration: 0.35 }}
      />
      <text
        x={x}
        y={y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={9}
        fontWeight="bold"
        fill={STATUS_TEXT[status]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {label}
      </text>
      {sublabel && (
        <text x={x} y={y + r + 12} textAnchor="middle" fontSize={8} fill="#64748b">
          {sublabel}
        </text>
      )}
    </g>
  );
}

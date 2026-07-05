import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  x: number;
  y: number;
  id: string;
  status?: 'idle' | 'active' | 'source' | 'target' | 'relay';
  data?: string;
}

const STATUS_FILL: Record<string, string> = {
  idle:   '#64748b',
  active: '#3b82f6',
  source: '#10b981',
  target: '#8b5cf6',
  relay:  '#f59e0b',
};

/** Węzeł topologii sieciowej (Mesh, Torus, Hiperkostka). */
export function GridNode({ x, y, id, status = 'idle', data }: Props) {
  const fill = STATUS_FILL[status] ?? STATUS_FILL.idle;
  return (
    <g>
      <motion.rect
        x={x - 22} y={y - 22} width={44} height={44} rx={6}
        animate={{ fill }}
        transition={{ duration: 0.3 }}
        stroke="#1e293b" strokeWidth={2}
      />
      <text
        x={x} y={y + 1}
        textAnchor="middle" dominantBaseline="middle"
        fontSize={11} fontWeight="bold" fill="white"
        style={{ userSelect: 'none' }}
      >
        {id}
      </text>
      {data && (
        <text x={x} y={y + 32} textAnchor="middle" fontSize={10} fill="#475569">
          {data}
        </text>
      )}
    </g>
  );
}

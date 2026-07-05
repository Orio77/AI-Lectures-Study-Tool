import React from 'react';
import { motion } from 'framer-motion';

export type NodeStatus = 'idle' | 'active' | 'waiting' | 'coordinator' | 'failed' | 'elected' | 'blocked';

const STATUS_FILL: Record<NodeStatus, string> = {
  idle:        '#64748b',
  active:      '#3b82f6',
  waiting:     '#f59e0b',
  coordinator: '#10b981',
  failed:      '#ef4444',
  elected:     '#8b5cf6',
  blocked:     '#f97316',
};

interface Props {
  x: number;
  y: number;
  label: string;
  status?: NodeStatus;
  r?: number;
  sublabel?: string;
}

export function ProcessNode({ x, y, label, status = 'idle', r = 28, sublabel }: Props) {
  const fill = STATUS_FILL[status];
  return (
    <g>
      <motion.circle
        cx={x} cy={y} r={r}
        animate={{ fill }}
        transition={{ duration: 0.35 }}
        stroke="#1e293b"
        strokeWidth={2}
      />
      <text
        x={x} y={y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={13}
        fontWeight="bold"
        fill="white"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {label}
      </text>
      {sublabel && (
        <text
          x={x} y={y + r + 14}
          textAnchor="middle"
          fontSize={11}
          fill="#334155"
        >
          {sublabel}
        </text>
      )}
    </g>
  );
}

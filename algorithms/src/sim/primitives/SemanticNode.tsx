import React from 'react';
import { motion } from 'framer-motion';

export type SemanticNodeKind = 'class' | 'instance' | 'part' | 'event';
export type SemanticNodeStatus = 'idle' | 'active' | 'highlight' | 'dim' | 'error';

export interface SemanticProperty {
  text: string;
  source: 'local' | 'inherited' | 'overridden';
}

const KIND_FILL: Record<SemanticNodeKind, string> = {
  class: '#dbeafe',
  instance: '#dcfce7',
  part: '#ffedd5',
  event: '#f3e8ff',
};

const KIND_STROKE: Record<SemanticNodeKind, string> = {
  class: '#2563eb',
  instance: '#16a34a',
  part: '#ea580c',
  event: '#9333ea',
};

const STATUS_STROKE: Partial<Record<SemanticNodeStatus, string>> = {
  active: '#3b82f6',
  highlight: '#f59e0b',
  error: '#ef4444',
  dim: '#cbd5e1',
};

interface Props {
  x: number;
  y: number;
  label: string;
  kind?: SemanticNodeKind;
  status?: SemanticNodeStatus;
  r?: number;
  properties?: SemanticProperty[];
  kindLabel?: string;
}

export function SemanticNode({
  x,
  y,
  label,
  kind = 'class',
  status = 'idle',
  r = 26,
  properties,
  kindLabel,
}: Props) {
  const fill = status === 'dim' ? '#f1f5f9' : KIND_FILL[kind];
  const stroke = STATUS_STROKE[status] ?? KIND_STROKE[kind];
  const strokeWidth = status === 'active' || status === 'highlight' ? 3 : 2;

  const propBoxY = y + r + 14;
  const propLineH = 13;

  return (
    <g>
      <motion.rect
        x={x - r}
        y={y - r * 0.65}
        width={r * 2}
        height={r * 1.3}
        rx={8}
        animate={{ fill, stroke, strokeWidth }}
        transition={{ duration: 0.35 }}
      />
      <text
        x={x}
        y={y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={12}
        fontWeight="bold"
        fill="#0f172a"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {label}
      </text>
      {(kindLabel ?? kind) && (
        <text x={x} y={y - r - 6} textAnchor="middle" fontSize={9} fill="#64748b">
          {kindLabel ?? kind}
        </text>
      )}
      {properties && properties.length > 0 && (
        <g>
          {properties.map((p, i) => {
            const py = propBoxY + i * propLineH;
            const color =
              p.source === 'local'
                ? '#1d4ed8'
                : p.source === 'inherited'
                  ? '#64748b'
                  : '#b45309';
            const prefix =
              p.source === 'local' ? '• ' : p.source === 'inherited' ? '↑ ' : '≠ ';
            return (
              <text key={`${p.text}-${i}`} x={x} y={py} textAnchor="middle" fontSize={9} fill={color}>
                {prefix}
                {p.text}
              </text>
            );
          })}
        </g>
      )}
    </g>
  );
}

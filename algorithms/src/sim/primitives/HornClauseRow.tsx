import React from 'react';
import { motion } from 'framer-motion';

export type HornRowKind = 'fact' | 'rule';
export type HornRowStatus = 'idle' | 'checking' | 'fired' | 'blocked' | 'proved' | 'failed';

const STATUS_STYLE: Record<HornRowStatus, { bg: string; stroke: string; text: string }> = {
  idle: { bg: '#f8fafc', stroke: '#cbd5e1', text: '#334155' },
  checking: { bg: '#dbeafe', stroke: '#3b82f6', text: '#1e40af' },
  fired: { bg: '#dcfce7', stroke: '#22c55e', text: '#166534' },
  blocked: { bg: '#fee2e2', stroke: '#ef4444', text: '#991b1b' },
  proved: { bg: '#dcfce7', stroke: '#16a34a', text: '#14532d' },
  failed: { bg: '#fee2e2', stroke: '#dc2626', text: '#7f1d1d' },
};

interface Props {
  x: number;
  y: number;
  width: number;
  kind: HornRowKind;
  label: string;
  status?: HornRowStatus;
  id?: string;
}

/** Wiersz faktu lub reguły Hornowskiej w bazie wiedzy. */
export function HornClauseRow({
  x,
  y,
  width,
  kind,
  label,
  status = 'idle',
  id,
}: Props) {
  const style = STATUS_STYLE[status];
  const h = 22;
  return (
    <g>
      <motion.rect
        x={x}
        y={y}
        width={width}
        height={h}
        rx={4}
        animate={{ fill: style.bg }}
        stroke={style.stroke}
        strokeWidth={status === 'idle' ? 1 : 1.5}
        transition={{ duration: 0.3 }}
      />
      {id && (
        <text x={x + 6} y={y + 14} fontSize={9} fontWeight="bold" fill="#64748b">
          {id}
        </text>
      )}
      <text
        x={x + (id ? 28 : 8)}
        y={y + 14}
        fontSize={10}
        fontFamily="ui-monospace, monospace"
        fill={style.text}
      >
        {kind === 'fact' ? '⊢ ' : ''}
        {label}
      </text>
    </g>
  );
}

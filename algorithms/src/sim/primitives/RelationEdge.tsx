import React from 'react';
import { motion } from 'framer-motion';

export type SemanticRelation = 'is-a' | 'instance' | 'has-part' | 'has' | 'gave' | 'wrong';

const REL_STYLE: Record<
  SemanticRelation,
  { stroke: string; dash?: string; label: string }
> = {
  'is-a': { stroke: '#2563eb', label: 'is-a' },
  instance: { stroke: '#16a34a', label: 'instance' },
  'has-part': { stroke: '#ea580c', label: 'has-part' },
  has: { stroke: '#7c3aed', label: 'has' },
  gave: { stroke: '#9333ea', label: 'gave' },
  wrong: { stroke: '#ef4444', dash: '5,4', label: '???' },
};

interface Props {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  relation: SemanticRelation;
  active?: boolean;
  dim?: boolean;
  labelOverride?: string;
  /** 0 = start, 1 = end */
  labelT?: number;
  labelOffset?: number;
  /** Skróć odcinek przy węzłach (px). */
  nodePad?: number;
}

export function RelationEdge({
  x1,
  y1,
  x2,
  y2,
  relation,
  active = false,
  dim = false,
  labelOverride,
  labelT = 0.45,
  labelOffset = 0,
  nodePad = 18,
}: Props) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  const sx = x1 + ux * nodePad;
  const sy = y1 + uy * nodePad;
  const ex = x2 - ux * nodePad;
  const ey = y2 - uy * nodePad;

  const style = REL_STYLE[relation];
  const stroke = dim ? '#cbd5e1' : active ? style.stroke : style.stroke;
  const strokeWidth = active ? 3 : dim ? 1 : 2;
  const opacity = dim ? 0.35 : 1;

  const lx0 = sx + (ex - sx) * labelT;
  const ly0 = sy + (ey - sy) * labelT;
  const nx = -uy;
  const ny = ux;
  const lx = lx0 + nx * labelOffset;
  const ly = ly0 + ny * labelOffset;

  const ah = 7;
  const ax = ex - ux * ah;
  const ay = ey - uy * ah;

  return (
    <g opacity={opacity}>
      <motion.line
        x1={sx}
        y1={sy}
        x2={ex}
        y2={ey}
        strokeDasharray={style.dash}
        animate={{ stroke, strokeWidth }}
        transition={{ duration: 0.3 }}
        markerEnd="url(#semantic-arrow)"
      />
      <polygon
        points={`${ex},${ey} ${ax - nx * 4},${ay - ny * 4} ${ax + nx * 4},${ay + ny * 4}`}
        fill={stroke}
      />
      <rect
        x={lx - 22}
        y={ly - 8}
        width={44}
        height={14}
        rx={3}
        fill="white"
        fillOpacity={0.92}
      />
      <text
        x={lx}
        y={ly + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={9}
        fontWeight={active ? 'bold' : 'normal'}
        fill={stroke}
        style={{ pointerEvents: 'none' }}
      >
        {labelOverride ?? style.label}
      </text>
    </g>
  );
}

/** Definicja markera strzałki — wstaw raz w scenie SVG. */
export function SemanticArrowDefs() {
  return (
    <defs>
      <marker
        id="semantic-arrow"
        markerWidth="8"
        markerHeight="8"
        refX="6"
        refY="3"
        orient="auto"
        markerUnits="strokeWidth"
      >
        <path d="M0,0 L0,6 L8,3 z" fill="#64748b" />
      </marker>
    </defs>
  );
}

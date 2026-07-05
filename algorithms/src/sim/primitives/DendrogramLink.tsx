import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  /** Pozycja x lewego liścia (lub poddrzewa). */
  xLeft: number;
  /** Pozycja x prawego liścia (lub poddrzewa). */
  xRight: number;
  /** Y liści (dolna krawędź dendrogramu). */
  yLeaf: number;
  /** Y poziomu scalenia — im wyżej (mniejsze y), tym późniejsze scalenie. */
  yMerge: number;
  /** Etykieta wysokości scalenia (odległość). */
  heightLabel?: string;
  active?: boolean;
  color?: string;
}

/**
 * Pojedyncze scalenie w dendrogramie: dwie pionowe linie od liści w górę,
 * połączone poziomą linią na wysokości yMerge.
 */
export function DendrogramLink({
  xLeft,
  xRight,
  yLeaf,
  yMerge,
  heightLabel,
  active = false,
  color = '#64748b',
}: Props) {
  const xMid = (xLeft + xRight) / 2;
  const stroke = active ? '#f59e0b' : color;
  const sw = active ? 2.5 : 1.5;

  return (
    <g>
      <motion.line
        x1={xLeft} y1={yLeaf} x2={xLeft} y2={yMerge}
        stroke={stroke} strokeWidth={sw}
        animate={{ opacity: active ? 1 : 0.85 }}
        transition={{ duration: 0.3 }}
      />
      <motion.line
        x1={xRight} y1={yLeaf} x2={xRight} y2={yMerge}
        stroke={stroke} strokeWidth={sw}
        animate={{ opacity: active ? 1 : 0.85 }}
        transition={{ duration: 0.3 }}
      />
      <motion.line
        x1={xLeft} y1={yMerge} x2={xRight} y2={yMerge}
        stroke={stroke} strokeWidth={sw}
        animate={{ opacity: active ? 1 : 0.85 }}
        transition={{ duration: 0.3 }}
      />
      {heightLabel && (
        <text
          x={xMid + 6} y={yMerge + 4}
          fontSize={9} fill={active ? '#b45309' : '#64748b'}
          fontWeight={active ? 'bold' : 'normal'}
        >
          {heightLabel}
        </text>
      )}
    </g>
  );
}

/** Pozioma linia „cięcia" dendrogramu na zadanej wysokości. */
export function DendrogramCutLine({
  x1,
  x2,
  y,
  label,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
}) {
  return (
    <g>
      <line
        x1={x1} y1={y} x2={x2} y2={y}
        stroke="#ef4444" strokeWidth={2} strokeDasharray="6,4"
      />
      <text x={x2 + 6} y={y + 4} fontSize={10} fill="#b91c1c" fontWeight="bold">
        {label}
      </text>
    </g>
  );
}

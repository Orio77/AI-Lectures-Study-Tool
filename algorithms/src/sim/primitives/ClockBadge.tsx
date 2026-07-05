import React from 'react';
import { motion } from 'framer-motion';

interface ScalarProps {
  variant: 'scalar';
  x: number; y: number;
  value: number;
  label?: string;
}

interface VectorProps {
  variant: 'vector';
  x: number; y: number;
  values: number[];
  processLabels?: string[];
  highlight?: number; // index of the cell to highlight
}

type Props = ScalarProps | VectorProps;

/**
 * Zegar Lamporta (scalar) lub wektorowy (vector).
 * Używaj w SVG wewnątrz Stage.
 */
export function ClockBadge(props: Props) {
  if (props.variant === 'scalar') {
    const { x, y, value, label } = props;
    return (
      <g>
        <motion.rect
          x={x - 26} y={y - 14} width={52} height={28} rx={5}
          animate={{ fill: '#dbeafe' }}
          transition={{ duration: 0.3 }}
          stroke="#93c5fd" strokeWidth={1.5}
        />
        <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle"
          fontSize={13} fontWeight="bold" fill="#1e40af">
          t={value}
        </text>
        {label && (
          <text x={x} y={y + 22} textAnchor="middle" fontSize={10} fill="#64748b">{label}</text>
        )}
      </g>
    );
  }

  const { x, y, values, processLabels, highlight } = props;
  const cellW = 32;
  const totalW = values.length * cellW;
  const startX = x - totalW / 2;

  return (
    <g>
      {values.map((v, i) => {
        const isHl = highlight === i;
        return (
          <g key={i}>
            <motion.rect
              x={startX + i * cellW} y={y - 14} width={cellW} height={28}
              animate={{ fill: isHl ? '#fef9c3' : '#f0fdf4' }}
              transition={{ duration: 0.3 }}
              stroke={isHl ? '#fde047' : '#86efac'} strokeWidth={1.5}
            />
            <text
              x={startX + i * cellW + cellW / 2} y={y + 1}
              textAnchor="middle" dominantBaseline="middle"
              fontSize={12} fontWeight="bold"
              fill={isHl ? '#854d0e' : '#166534'}
            >
              {v}
            </text>
          </g>
        );
      })}
      {processLabels && processLabels.map((l, i) => (
        <text key={i}
          x={startX + i * cellW + cellW / 2} y={y + 22}
          textAnchor="middle" fontSize={10} fill="#64748b">
          {l}
        </text>
      ))}
    </g>
  );
}

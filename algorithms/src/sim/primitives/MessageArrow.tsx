import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type ArrowVariant = 'normal' | 'lost' | 'delayed' | 'ack';

const VARIANT: Record<ArrowVariant, { color: string; markerId: string; dash?: string }> = {
  normal:  { color: '#3b82f6', markerId: 'ah-blue' },
  ack:     { color: '#10b981', markerId: 'ah-green' },
  delayed: { color: '#f59e0b', markerId: 'ah-amber', dash: '7,4' },
  lost:    { color: '#ef4444', markerId: 'ah-red',   dash: '7,4' },
};

interface Props {
  id: string;
  x1: number; y1: number;
  x2: number; y2: number;
  label?: string;
  variant?: ArrowVariant;
  visible?: boolean;
}

/**
 * Animowana strzałka komunikatu. Pojawia się / znika przez AnimatePresence.
 * Markery arrowhead są zdefiniowane globalnie w Stage.tsx (ah-blue, ah-green itd.).
 */
export function MessageArrow({ id, x1, y1, x2, y2, label, variant = 'normal', visible = true }: Props) {
  const { color, markerId, dash } = VARIANT[variant];
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  return (
    <AnimatePresence>
      {visible && (
        <motion.g
          key={id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <line
            x1={x1} y1={y1}
            x2={x2} y2={y2}
            stroke={color}
            strokeWidth={2}
            strokeDasharray={dash}
            markerEnd={`url(#${markerId})`}
          />
          {label && (
            <text
              x={mx} y={my - 8}
              textAnchor="middle"
              fontSize={11}
              fontWeight="bold"
              fill={color}
            >
              {label}
            </text>
          )}
          {variant === 'lost' && (
            <text x={mx} y={my + 18} textAnchor="middle" fontSize={18} fill={color}>✕</text>
          )}
        </motion.g>
      )}
    </AnimatePresence>
  );
}

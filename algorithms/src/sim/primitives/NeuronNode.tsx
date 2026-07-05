import React from 'react';
import { motion } from 'framer-motion';

export type NeuronKind = 'input' | 'hidden' | 'output';
export type NeuronStatus = 'idle' | 'computing' | 'done';

const KIND_FILL: Record<NeuronKind, Record<NeuronStatus, string>> = {
  // Wejście celowo dostaje jeden, "martwy" odcień szarości niezależnie od statusu —
  // węzeł wejściowy niczego nie liczy, więc nie ma dla niego sensownej fazy "computing"/"done".
  input: { idle: '#94a3b8', computing: '#94a3b8', done: '#94a3b8' },
  hidden: { idle: '#c7d2fe', computing: '#6366f1', done: '#4338ca' },
  output: { idle: '#bbf7d0', computing: '#10b981', done: '#047857' },
};

interface Props {
  x: number;
  y: number;
  label: string;
  kind: NeuronKind;
  status?: NeuronStatus;
  /** Dla kind='input' — surowa wartość cechy (bez wag/aktywacji). */
  value?: number;
  /** Ważona suma z = Σw·wejście + b, pokazywana jeśli już policzona. */
  z?: number;
  /** Wartość po aktywacji a = f(z), pokazywana jeśli już policzona. */
  a?: number;
  /** Etykieta funkcji aktywacji (np. "ReLU", "sigmoid") pod węzłem. */
  activationLabel?: string;
  r?: number;
}

/**
 * Węzeł sieci neuronowej — rozróżnia WIZUALNIE trzy różne role:
 * - kind='input': przerywana obwódka + kwadrat, bo to NIE jest neuron — to tylko
 *   "gniazdo" trzymające surową wartość cechy, bez wag i bez aktywacji.
 * - kind='hidden' / 'output': pełne koło (faktyczny neuron liczący z i a), ale z
 *   różną paletą kolorów, żeby dało się gołym okiem odróżnić "warstwę budującą
 *   cechy" (hidden) od "warstwy kształtującej wynik zadania" (output).
 */
export function NeuronNode({ x, y, label, kind, status = 'idle', value, z, a, activationLabel, r = 26 }: Props) {
  const fill = KIND_FILL[kind][status];
  const isComputing = status === 'computing';

  if (kind === 'input') {
    const w = r * 1.7;
    const h = r * 1.5;
    return (
      <g>
        <motion.rect
          x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8}
          animate={{ fill }}
          transition={{ duration: 0.3 }}
          stroke="#334155" strokeWidth={1.5} strokeDasharray="4,3"
        />
        <text x={x} y={y - 4} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#0f172a">
          {label}
        </text>
        {value !== undefined && (
          <text x={x} y={y + 13} textAnchor="middle" fontSize={11} fill="#1e293b">
            {value.toFixed(2)}
          </text>
        )}
      </g>
    );
  }

  const textColor = status === 'idle' ? '#1e293b' : 'white';

  return (
    <g>
      <motion.circle
        cx={x} cy={y}
        animate={{ fill, r: isComputing ? r + 3 : r }}
        transition={{ duration: 0.3 }}
        stroke="#1e293b" strokeWidth={2}
      />
      <text x={x} y={y - 4} textAnchor="middle" fontSize={12} fontWeight="bold" fill={textColor}>
        {label}
      </text>
      {(z !== undefined || a !== undefined) && (
        <text x={x} y={y + 11} textAnchor="middle" fontSize={8.5} fill={textColor}>
          {z !== undefined ? `z=${z.toFixed(2)}` : ''}
          {z !== undefined && a !== undefined ? '  ' : ''}
          {a !== undefined ? `a=${a.toFixed(2)}` : ''}
        </text>
      )}
      {activationLabel && (
        <text x={x} y={y + r + 15} textAnchor="middle" fontSize={10} fill="#475569">
          {activationLabel}
        </text>
      )}
    </g>
  );
}

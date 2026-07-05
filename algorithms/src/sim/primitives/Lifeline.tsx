import React from 'react';

interface Props {
  x: number;
  y1: number;
  y2: number;
  label: string;
  labelY?: number;
}

/** Pionowa linia życia procesu na diagramie sekwencji (czas płynie w dół). */
export function Lifeline({ x, y1, y2, label, labelY }: Props) {
  return (
    <g>
      <text
        x={x}
        y={labelY ?? y1 - 14}
        textAnchor="middle"
        fontSize={14}
        fontWeight="bold"
        fill="#1e293b"
      >
        {label}
      </text>
      <line
        x1={x} y1={y1}
        x2={x} y2={y2}
        stroke="#94a3b8"
        strokeWidth={1.5}
        strokeDasharray="5,4"
      />
    </g>
  );
}

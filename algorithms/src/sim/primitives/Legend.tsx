import React from 'react';

type Shape = 'circle' | 'rect' | 'line';

interface LegendItem {
  color: string;
  label: string;
  shape?: Shape;
}

interface Props {
  items: LegendItem[];
  x?: number;
  y?: number;
}

/** Legenda kolorów/symboli — umieść w rogu SVG. */
export function Legend({ items, x = 10, y = 10 }: Props) {
  return (
    <g>
      <rect x={x - 6} y={y - 6} width={160} height={items.length * 22 + 8} rx={5}
        fill="white" fillOpacity={0.85} stroke="#e2e8f0" strokeWidth={1} />
      {items.map((item, i) => (
        <g key={i} transform={`translate(${x}, ${y + i * 22})`}>
          {item.shape === 'line' ? (
            <line x1={2} y1={9} x2={22} y2={9} stroke={item.color} strokeWidth={2.5} />
          ) : item.shape === 'rect' ? (
            <rect x={2} y={1} width={18} height={16} rx={3} fill={item.color} />
          ) : (
            <circle cx={12} cy={9} r={8} fill={item.color} />
          )}
          <text x={28} y={13} fontSize={11} fill="#334155">{item.label}</text>
        </g>
      ))}
    </g>
  );
}

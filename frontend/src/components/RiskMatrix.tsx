import {
  CartesianGrid,
  Cell,
  ReferenceArea,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RiskResponse } from '../types/api';
import { priorityColor } from '../constants/labels';

interface Props {
  risks: RiskResponse[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const CELLS: { p: number; i: number; color: string }[] = [];
for (let p = 1; p <= 5; p++) {
  for (let i = 1; i <= 5; i++) {
    const product = p * i;
    const color =
      product <= 4 ? '#d1fae5' : product <= 9 ? '#fef3c7' : '#fee2e2';
    CELLS.push({ p, i, color });
  }
}

export default function RiskMatrix({ risks, selectedId, onSelect }: Props) {
  const data = risks.map((r) => ({
    id: r.id,
    title: r.title,
    probability: r.probability,
    impact: r.impact,
    priority: r.priority,
    category: r.category,
  }));

  return (
    <div className="risk-matrix">
      <ResponsiveContainer width="100%" height={440}>
        <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 20 }}>
          {CELLS.map(({ p, i, color }) => (
            <ReferenceArea
              key={`${p}-${i}`}
              x1={p - 0.5}
              x2={p + 0.5}
              y1={i - 0.5}
              y2={i + 0.5}
              fill={color}
              fillOpacity={0.55}
              stroke="#fff"
              strokeWidth={1}
            />
          ))}

          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />

          <XAxis
            type="number"
            dataKey="probability"
            domain={[0.5, 5.5]}
            ticks={[1, 2, 3, 4, 5]}
            label={{
              value: 'Вероятность',
              position: 'insideBottom',
              offset: -15,
            }}
          />
          <YAxis
            type="number"
            dataKey="impact"
            domain={[0.5, 5.5]}
            ticks={[1, 2, 3, 4, 5]}
            reversed
            label={{
              value: 'Влияние',
              angle: -90,
              position: 'insideLeft',
            }}
          />

          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="matrix-tooltip">
                  <strong>{d.title}</strong>
                  <div>
                    P={d.probability} × I={d.impact} ={' '}
                    {d.probability * d.impact}
                  </div>
                </div>
              );
            }}
          />

          <Scatter data={data} shape="circle">
            {data.map((r) => (
              <Cell
                key={r.id}
                fill={priorityColor(r.priority)}
                stroke={selectedId === r.id ? '#111827' : '#fff'}
                strokeWidth={selectedId === r.id ? 3 : 1}
                r={selectedId === r.id ? 12 : 9}
                onClick={() => onSelect(r.id)}
                style={{ cursor: 'pointer' }}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
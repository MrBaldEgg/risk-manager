import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { RiskResponse, RiskUpdate } from '../types/api';
import {
  RISK_CATEGORY_LABELS,
  RISK_PRIORITY_LABELS,
  priorityColor,
} from '../constants/labels';

const SCORE_COLORS = ['#23a55a', '#7db83a', '#f0b232', '#ed8e38', '#da373c'];

function ScoreSelector({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="score-selector" role="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`Оценка ${n}`}
          className={`score-square ${n <= value ? 'active' : ''}`}
          style={
            { '--score-color': SCORE_COLORS[n - 1] } as React.CSSProperties
          }
          onClick={() => onChange(n)}
          disabled={disabled}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

interface Props {
  projectId: string;
  risks: RiskResponse[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpdate: (riskId: string, patch: RiskUpdate) => Promise<void>;
}

export default function RiskList({
  projectId,
  risks,
  selectedId,
  onSelect,
  onUpdate,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
    onSelect(id);
  };

  const save = async (
    riskId: string,
    field: 'probability' | 'impact',
    value: number,
  ) => {
    setSavingId(riskId);
    try {
      await onUpdate(riskId, { [field]: value });
    } finally {
      setSavingId(null);
    }
  };

  if (risks.length === 0) {
    return (
      <p className="muted">
        Риски не найдены. Пройдите анкету, чтобы сгенерировать их.
      </p>
    );
  }

  return (
    <div className="risk-list">
      {risks.map((r) => {
        const isSelected = selectedId === r.id;
        const isExpanded = expandedId === r.id;
        const saving = savingId === r.id;
        const product = r.probability * r.impact;

        return (
          <div
            key={r.id}
            className={`risk-item ${isSelected ? 'risk-item-selected' : ''}`}
          >
            <div
              className="risk-item-header"
              onClick={() => toggle(r.id)}
              role="button"
              tabIndex={0}
            >
              <span
                className="risk-dot"
                style={{ background: priorityColor(r.priority) }}
              />
              <div className="risk-main">
                <div className="risk-title">{r.title}</div>
                <div className="risk-meta">
                  {RISK_CATEGORY_LABELS[r.category]} · P={r.probability} × I=
                  {r.impact} = {product} ·{' '}
                  <span
                    style={{
                      color: priorityColor(r.priority),
                      fontWeight: 600,
                    }}
                  >
                    {r.priority ? RISK_PRIORITY_LABELS[r.priority] : '—'}
                  </span>
                </div>
                <Link
                  to={`/projects/${projectId}/risks/${r.id}`}
                  className="risk-solution-link"
                  onClick={(e) => e.stopPropagation()}
                >
                  Решение →
                </Link>
              </div>
            </div>

            {isExpanded && (
              <div className="risk-item-body">
                {r.description && (
                  <p className="risk-description">{r.description}</p>
                )}

                <div className="risk-controls">
                  <div className="risk-control-row">
                    <span className="risk-control-label">Вероятность</span>
                    <ScoreSelector
                      value={r.probability}
                      onChange={(v) => save(r.id, 'probability', v)}
                      disabled={saving}
                    />
                  </div>
                  <div className="risk-control-row">
                    <span className="risk-control-label">Влияние</span>
                    <ScoreSelector
                      value={r.impact}
                      onChange={(v) => save(r.id, 'impact', v)}
                      disabled={saving}
                    />
                  </div>
                </div>

                {saving && <span className="muted">Сохраняем…</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
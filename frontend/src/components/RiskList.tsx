import { useState } from 'react';
import type { RiskResponse, RiskUpdate } from '../types/api';
import {
  RISK_CATEGORY_LABELS,
  RISK_PRIORITY_LABELS,
  priorityColor,
} from '../constants/labels';

interface Props {
  risks: RiskResponse[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpdate: (riskId: string, patch: RiskUpdate) => Promise<void>;
}

export default function RiskList({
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
                    {r.priority
                      ? RISK_PRIORITY_LABELS[r.priority]
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            {isExpanded && (
              <div className="risk-item-body">
                {r.description && (
                  <p className="risk-description">{r.description}</p>
                )}

                <div className="risk-controls">
                  <label>
                    Вероятность: <strong>{r.probability}</strong>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={r.probability}
                      disabled={saving}
                      onChange={(e) =>
                        save(r.id, 'probability', Number(e.target.value))
                      }
                    />
                  </label>
                  <label>
                    Влияние: <strong>{r.impact}</strong>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={r.impact}
                      disabled={saving}
                      onChange={(e) =>
                        save(r.id, 'impact', Number(e.target.value))
                      }
                    />
                  </label>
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
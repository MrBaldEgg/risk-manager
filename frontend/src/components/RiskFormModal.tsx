import { type FormEvent, useState } from 'react';
import Modal from './Modal';
import { ApiError } from '../api/client';
import { createRisk } from '../api/risks';
import { RISK_CATEGORY_LABELS } from '../constants/labels';
import type { RiskCategory, RiskResponse } from '../types/api';

const CATEGORIES = Object.keys(RISK_CATEGORY_LABELS) as RiskCategory[];

interface Props {
  projectId: string;
  onClose: () => void;
  onCreated: (risk: RiskResponse) => void;
}

export default function RiskFormModal({
  projectId,
  onClose,
  onCreated,
}: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<RiskCategory>('operational');
  const [probability, setProbability] = useState(3);
  const [impact, setImpact] = useState(3);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const risk = await createRisk(projectId, {
        title: title.trim(),
        description: description.trim() || null,
        category,
        probability,
        impact,
        project_id: projectId,
      });
      onCreated(risk);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось создать риск',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const product = probability * impact;

  return (
    <Modal title="Новый риск" onClose={onClose}>
      <form onSubmit={onSubmit} className="modal-form">
        {error && <div className="form-error">{error}</div>}

        <label>
          Название *
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={500}
            autoFocus
            placeholder="Например: Уход ключевого сотрудника"
          />
        </label>

        <label>
          Описание
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Что может произойти и к чему это приведёт"
          />
        </label>

        <label>
          Категория
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as RiskCategory)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {RISK_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>

        <div className="form-row">
          <label>
            Вероятность: <strong>{probability}</strong>
            <input
              type="range"
              min={1}
              max={5}
              value={probability}
              onChange={(e) => setProbability(Number(e.target.value))}
            />
          </label>
          <label>
            Влияние: <strong>{impact}</strong>
            <input
              type="range"
              min={1}
              max={5}
              value={impact}
              onChange={(e) => setImpact(Number(e.target.value))}
            />
          </label>
        </div>

        <p className="muted">
          Приоритет: P×I = {product}{' '}
          {product >= 15 ? '· высокий' : product >= 6 ? '· средний' : '· низкий'}
        </p>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            Отмена
          </button>
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Создаём…' : 'Добавить риск'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
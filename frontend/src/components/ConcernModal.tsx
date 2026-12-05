import { type FormEvent, useState } from 'react';
import Modal from './Modal';
import { ApiError } from '../api/client';
import { submitConcern } from '../api/risks';
import type { RiskResponse } from '../types/api';

interface Props {
  projectId: string;
  onClose: () => void;
  onGenerated: (risks: RiskResponse[]) => void;
}

export default function ConcernModal({
  projectId,
  onClose,
  onGenerated,
}: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await submitConcern(projectId, text.trim());
      onGenerated(result.risks);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось обработать',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const tooShort = text.trim().length < 3;

  return (
    <Modal title="Поделиться переживанием" onClose={onClose}>
      <form onSubmit={onSubmit} className="modal-form">
        <p className="muted">
          Опишите своими словами, что вас беспокоит в проекте. Система
          попробует определить риск и добавит его в матрицу.
        </p>

        {error && <div className="form-error">{error}</div>}

        <label>
          Что вас беспокоит?
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            required
            minLength={3}
            maxLength={2000}
            autoFocus
            placeholder="Например: боюсь, что ключевой поставщик поднимет цены и придётся пересматривать всю экономику"
          />
        </label>

        <p className="muted" style={{ fontSize: '0.8rem' }}>
          Подсказка: система распознаёт слова вроде «конкурент», «налоговая»,
          «поставщик», «увольнение», «сбой», «данные».
        </p>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            Отмена
          </button>
          <button
            type="submit"
            className="btn"
            disabled={submitting || tooShort}
          >
            {submitting ? 'Анализируем…' : 'Проанализировать'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
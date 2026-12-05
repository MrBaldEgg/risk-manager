import { type FormEvent, useState } from 'react';
import Modal from './Modal';
import { ApiError } from '../api/client';
import { createMatrixPoint } from '../api/matrix';
import type { MatrixCategory } from '../types/api';

interface Props {
  projectId: string;
  category: MatrixCategory;
  categoryLabel: string;
  onClose: () => void;
  onCreated: () => void;
}

export default function MatrixPointModal({
  projectId,
  category,
  categoryLabel,
  onClose,
  onCreated,
}: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await createMatrixPoint(projectId, {
        category,
        text: text.trim(),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось создать');
    } finally {
      setSubmitting(false);
    }
  };

  const isRisky =
    category === 'swot_weakness' ||
    category === 'swot_threat' ||
    category.startsWith('pest_');

  return (
    <Modal title={`Добавить в «${categoryLabel}»`} onClose={onClose}>
      <form onSubmit={onSubmit} className="modal-form">
        {error && <div className="form-error">{error}</div>}

        <label>
          Текст пункта
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            required
            minLength={1}
            maxLength={2000}
            autoFocus
            placeholder="Кратко сформулируйте мысль"
          />
        </label>

        {isRisky && (
          <p className="muted" style={{ fontSize: '0.85rem' }}>
            💡 Этот сектор «рисковый» — при добавлении автоматически создастся
            риск в матрице рисков.
          </p>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Создаём…' : 'Добавить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
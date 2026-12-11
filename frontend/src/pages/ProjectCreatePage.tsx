import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createProject } from '../api/projects';
import { ApiError } from '../api/client';
import { SPHERE_LABELS } from '../constants/labels';
import type { BusinessSphere } from '../types/api';


const SPHERES = Object.keys(SPHERE_LABELS) as BusinessSphere[];

export default function ProjectCreatePage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sphere, setSphere] = useState<BusinessSphere>('other');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const project = await createProject({
        name: name.trim(),
        description: description.trim() || null,
        sphere,
      });
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось создать проект',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Link to="/projects" className="back-link">
        ← К проектам
      </Link>
      <h1>Новый проект</h1>
      <p className="muted">
        Заполните базовую информацию — потом можно будет пройти анкету и
        получить оценку рисков.
      </p>

      <form onSubmit={onSubmit} className="form-wide">
        {error && <div className="form-error">{error}</div>}

        <label>
          Название проекта *
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={255}
            placeholder="Например: Кофейня на Ленина"
          />
        </label>

        <label>
          Сфера бизнеса
          <select
            value={sphere}
            onChange={(e) => setSphere(e.target.value as BusinessSphere)}
          >
            {SPHERES.map((s) => (
              <option key={s} value={s}>
                {SPHERE_LABELS[s]}
              </option>
            ))}
          </select>
        </label>

        <label>
          Описание
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Кратко опишите бизнес или идею проекта"
          />
        </label>

        <div className="form-actions">
          <Link to="/projects" className="btn btn-secondary">
            Отмена
          </Link>
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Создаём…' : 'Создать проект'}
          </button>
        </div>
      </form>
    </>
  );
}
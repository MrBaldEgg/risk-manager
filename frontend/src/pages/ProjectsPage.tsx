import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listProjects } from '../api/projects';
import { ApiError } from '../api/client';
import type { ProjectResponse } from '../types/api';
import { SPHERE_LABELS, STATUS_LABELS } from '../constants/labels';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Не удалось загрузить'),
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-header">
        <h1>Мои проекты</h1>
        <button className="btn" onClick={() => navigate('/projects/new')}>
          + Создать проект
        </button>
      </div>

      {loading && <p className="muted">Загрузка…</p>}

      {error && <div className="form-error">{error}</div>}

      {!loading && !error && projects.length === 0 && (
        <div className="empty-state">
          <p>У вас пока нет проектов.</p>
          <button className="btn" onClick={() => navigate('/projects/new')}>
            Создать первый проект
          </button>
        </div>
      )}

      {projects.length > 0 && (
        <div className="projects-grid">
          {projects.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} className="project-card">
              <span className={`status-badge status-${p.status}`}>
                {STATUS_LABELS[p.status]}
              </span>
              <h3>{p.name}</h3>
              {p.description && <p className="meta">{p.description}</p>}
              <p className="meta">
                {SPHERE_LABELS[p.sphere]} ·{' '}
                {new Date(p.created_at).toLocaleDateString('ru-RU')}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
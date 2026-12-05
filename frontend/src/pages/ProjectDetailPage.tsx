import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteProject, getProject } from '../api/projects';
import { ApiError } from '../api/client';
import type { ProjectResponse } from '../types/api';
import { SPHERE_LABELS, STATUS_LABELS } from '../constants/labels';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getProject(id)
      .then(setProject)
      .catch((err) =>
        setError(
          err instanceof ApiError && err.status === 404
            ? 'Проект не найден'
            : 'Не удалось загрузить проект',
        ),
      )
      .finally(() => setLoading(false));
  }, [id]);

  const onDelete = async () => {
    if (!project) return;
    if (!confirm(`Удалить проект «${project.name}»? Это действие необратимо.`))
      return;
    try {
      await deleteProject(project.id);
      navigate('/projects');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось удалить');
    }
  };

  if (loading) return <p className="muted">Загрузка…</p>;

  if (error || !project) {
    return (
      <>
        <div className="form-error">{error || 'Проект не найден'}</div>
        <Link to="/projects" className="back-link">
          ← К проектам
        </Link>
      </>
    );
  }

  return (
    <>
      <Link to="/projects" className="back-link">
        ← К проектам
      </Link>

      <div className="page-header">
        <h1>{project.name}</h1>
        <span className={`status-badge status-${project.status}`}>
          {STATUS_LABELS[project.status]}
        </span>
      </div>

      <div className="detail-card">
        <div className="detail-row">
          <span className="label">Сфера</span>
          <span className="value">{SPHERE_LABELS[project.sphere]}</span>
        </div>
        <div className="detail-row">
          <span className="label">Создан</span>
          <span className="value">
            {new Date(project.created_at).toLocaleString('ru-RU')}
          </span>
        </div>
        {project.description && (
          <div className="detail-row detail-description">
            <span className="label">Описание</span>
            <span className="value">{project.description}</span>
          </div>
        )}
      </div>

      <div className="detail-actions">
        <Link to={`/projects/${project.id}/questionnaire`} className="btn">
          Пройти анкету рисков
        </Link>
        <Link to={`/projects/${project.id}/risks`} className="btn btn-secondary">
          Риски проекта
        </Link>
        <Link to={`/projects/${project.id}/report`} className="btn btn-secondary">
          Отчёт
        </Link>
        <button className="btn btn-danger" onClick={onDelete}>
          Удалить проект
        </button>
      </div>

    </>
  );
}
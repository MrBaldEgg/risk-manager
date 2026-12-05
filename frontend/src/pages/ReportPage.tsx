import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProject } from '../api/projects';
import { listProjectRisks } from '../api/risks';
import { downloadProjectReport } from '../api/reports';
import { ApiError } from '../api/client';
import {
  RISK_CATEGORY_LABELS,
  RISK_PRIORITY_LABELS,
  SPHERE_LABELS,
  priorityColor,
} from '../constants/labels';
import type { ProjectResponse, RiskResponse } from '../types/api';

export default function ReportPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    if (!projectId) return;
    Promise.all([getProject(projectId), listProjectRisks(projectId)])
      .then(([p, r]) => {
        setProject(p);
        setRisks(r);
      })
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : 'Не удалось загрузить данные',
        ),
      )
      .finally(() => setLoading(false));
  }, [projectId]);

  const stats = useMemo(() => {
    const high = risks.filter((r) => r.priority === 'high').length;
    const medium = risks.filter((r) => r.priority === 'medium').length;
    const low = risks.filter((r) => r.priority === 'low').length;
    return { high, medium, low };
  }, [risks]);

  const top5 = useMemo(() => {
    const order = { high: 0, medium: 1, low: 2 } as Record<string, number>;
    return [...risks]
      .sort(
        (a, b) =>
          (order[a.priority ?? ''] ?? 3) - (order[b.priority ?? ''] ?? 3) ||
          b.probability * b.impact - a.probability * a.impact,
      )
      .slice(0, 5);
  }, [risks]);

  const onDownload = async () => {
    if (!projectId || !project) return;
    setDownloadError('');
    setDownloading(true);
    try {
      await downloadProjectReport(projectId, project.name);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Не удалось сформировать отчёт',
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <p className="muted">Загрузка отчёта…</p>;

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
      <Link to={`/projects/${project.id}`} className="back-link">
        ← К проекту
      </Link>

      <div className="page-header">
        <h1>Отчёт по проекту</h1>
        <button
          className="btn"
          onClick={onDownload}
          disabled={downloading}
        >
          {downloading ? 'Формируем PDF…' : 'Скачать PDF'}
        </button>
      </div>

      {downloadError && <div className="form-error">{downloadError}</div>}

      <div className="report-card">
        <h2>{project.name}</h2>
        <div className="report-meta">
          <div>
            <span className="label">Сфера</span>
            <span className="value">{SPHERE_LABELS[project.sphere]}</span>
          </div>
          <div>
            <span className="label">Дата создания</span>
            <span className="value">
              {new Date(project.created_at).toLocaleDateString('ru-RU')}
            </span>
          </div>
        </div>
        {project.description && (
          <p className="report-description">{project.description}</p>
        )}
      </div>

      <h2 className="report-section-title">Сводка по рискам</h2>
      <div className="risk-stats">
        <span className="stat stat-high">Высоких: {stats.high}</span>
        <span className="stat stat-medium">Средних: {stats.medium}</span>
        <span className="stat stat-low">Низких: {stats.low}</span>
        <span className="stat">Всего: {risks.length}</span>
      </div>

      <h2 className="report-section-title">Топ-5 приоритетных рисков</h2>

      {top5.length === 0 ? (
        <div className="empty-state">
          <p>Рисков пока нет — сформировать отчёт можно после прохождения анкеты.</p>
          <Link
            to={`/projects/${project.id}/questionnaire`}
            className="btn"
          >
            Пройти анкету
          </Link>
        </div>
      ) : (
        <div className="report-table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Риск</th>
                <th>Категория</th>
                <th>P</th>
                <th>I</th>
                <th>P×I</th>
                <th>Приоритет</th>
              </tr>
            </thead>
            <tbody>
              {top5.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td>{r.title}</td>
                  <td>{RISK_CATEGORY_LABELS[r.category]}</td>
                  <td className="num">{r.probability}</td>
                  <td className="num">{r.impact}</td>
                  <td className="num">{r.probability * r.impact}</td>
                  <td>
                    <span
                      className="report-priority"
                      style={{ color: priorityColor(r.priority) }}
                    >
                      {r.priority
                        ? RISK_PRIORITY_LABELS[r.priority]
                        : '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
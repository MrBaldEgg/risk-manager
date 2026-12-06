import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getRisk } from '../api/risks';
import {
  createSolution,
  getRecommendations,
  listRiskSolutions,
} from '../api/solutions';
import { ApiError } from '../api/client';
import SolutionCard from '../components/SolutionCard';
import SolutionPlan from '../components/SolutionPlan';
import Modal from '../components/Modal';
import {
  RISK_CATEGORY_LABELS,
  RISK_PRIORITY_LABELS,
  priorityColor,
} from '../constants/labels';
import type {
  RiskResponse,
  RiskSolution,
  SolutionTemplate,
} from '../types/api';

export default function RiskDetailPage() {
  const { id: projectId, riskId } = useParams<{
    id: string;
    riskId: string;
  }>();

  const [risk, setRisk] = useState<RiskResponse | null>(null);
  const [recommendations, setRecommendations] = useState<SolutionTemplate[]>(
    [],
  );
  const [solutions, setSolutions] = useState<RiskSolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTemplate, setSelectedTemplate] =
    useState<SolutionTemplate | null>(null);
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    if (!projectId || !riskId) return;
    setLoading(true);
    Promise.allSettled([
      getRisk(projectId, riskId),
      getRecommendations(projectId, riskId),
      listRiskSolutions(projectId, riskId),
    ])
      .then(([rR, recR, solR]) => {
        if (rR.status === 'rejected') {
          setError(
            rR.reason instanceof ApiError
              ? rR.reason.message
              : 'Не удалось загрузить риск',
          );
          return;
        }
        setRisk(rR.value);
        if (recR.status === 'fulfilled') setRecommendations(recR.value);
        if (solR.status === 'fulfilled') setSolutions(solR.value);
      })
      .finally(() => setLoading(false));
  }, [projectId, riskId]);

  const onCreateSolution = async () => {
    if (!projectId || !riskId || !selectedTemplate) return;
    setCreateError('');
    setCreating(true);
    try {
      const sol = await createSolution(
        projectId,
        riskId,
        selectedTemplate.id,
        startDate,
      );
      setSolutions((prev) => [sol, ...prev]);
      setSelectedTemplate(null);
    } catch (err) {
      setCreateError(
        err instanceof ApiError ? err.message : 'Не удалось создать план',
      );
    } finally {
      setCreating(false);
    }
  };

  const onSolutionChange = (updated: RiskSolution) => {
    setSolutions((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s)),
    );
  };

  const onSolutionDeleted = (id: string) => {
    setSolutions((prev) => prev.filter((s) => s.id !== id));
  };

  if (loading) return <p className="muted">Загрузка…</p>;

  if (error || !risk) {
    return (
      <>
        <div className="form-error">{error || 'Риск не найден'}</div>
        <Link to={`/projects/${projectId}`} className="back-link">
          ← К проекту
        </Link>
      </>
    );
  }

  return (
    <>
      <Link to={`/projects/${projectId}`} className="back-link">
        ← К проекту
      </Link>

      <div className="page-header">
        <h1>{risk.title}</h1>
        <span
          className="status-badge"
          style={{
            background: `${priorityColor(risk.priority)}20`,
            color: priorityColor(risk.priority),
          }}
        >
          {risk.priority
            ? RISK_PRIORITY_LABELS[risk.priority]
            : 'Без приоритета'}
        </span>
      </div>

      <p className="muted">
        {RISK_CATEGORY_LABELS[risk.category]} · P={risk.probability} × I=
        {risk.impact} = {risk.probability * risk.impact}
      </p>

      {risk.description && (
        <div className="detail-card" style={{ marginTop: '1rem' }}>
          <p style={{ margin: 0 }}>{risk.description}</p>
        </div>
      )}

      <h2 className="section-title">Типовые решения</h2>
      {recommendations.length === 0 ? (
        <p className="muted">
          Для этой категории рисков пока нет типовых решений.
        </p>
      ) : (
        <div className="solutions-grid">
          {recommendations.map((tpl) => (
            <SolutionCard
              key={tpl.id}
              template={tpl}
              onSelect={(t) => {
                setSelectedTemplate(t);
                setCreateError('');
              }}
            />
          ))}
        </div>
      )}

      <h2 className="section-title">
        Планы по риску {solutions.length > 0 && `(${solutions.length})`}
      </h2>
      {solutions.length === 0 ? (
        <p className="muted">
          Планов пока нет. Выберите типовое решение выше.
        </p>
      ) : (
        <div className="solution-plans">
          {solutions.map((sol) => (
            <SolutionPlan
              key={sol.id}
              projectId={projectId!}
              solution={sol}
              onChange={onSolutionChange}
              onDeleted={onSolutionDeleted}
            />
          ))}
        </div>
      )}

      {selectedTemplate && (
        <Modal
          title={`Создать план: ${selectedTemplate.title}`}
          onClose={() => setSelectedTemplate(null)}
        >
          <div className="modal-form">
            {createError && <div className="form-error">{createError}</div>}

            <label>
              Дата старта
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </label>

            <p className="muted" style={{ fontSize: '0.85rem' }}>
              Срок: {selectedTemplate.duration_days} дней. Шаги:{' '}
              {selectedTemplate.steps.length}.
            </p>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedTemplate(null)}
              >
                Отмена
              </button>
              <button
                type="button"
                className="btn"
                onClick={onCreateSolution}
                disabled={creating}
              >
                {creating ? 'Создаём…' : 'Создать план'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
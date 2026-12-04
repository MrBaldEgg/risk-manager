import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { listProjectRisks, updateRisk } from '../api/risks';
import { ApiError } from '../api/client';
import RiskMatrix from '../components/RiskMatrix';
import RiskList from '../components/RiskList';
import type { RiskResponse, RiskUpdate } from '../types/api';

export default function RisksPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const [search] = useSearchParams();
  const analysisId = search.get('analysis');

  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    listProjectRisks(projectId)
      .then((data) => {
        setRisks(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : 'Не удалось загрузить риски',
        ),
      )
      .finally(() => setLoading(false));
  }, [projectId]);

  const onUpdate = async (riskId: string, patch: RiskUpdate) => {
    if (!projectId) return;
    const updated = await updateRisk(projectId, riskId, patch);
    setRisks((prev) => prev.map((r) => (r.id === riskId ? updated : r)));
  };

  const stats = useMemo(() => {
    const high = risks.filter((r) => r.priority === 'high').length;
    const medium = risks.filter((r) => r.priority === 'medium').length;
    const low = risks.filter((r) => r.priority === 'low').length;
    return { high, medium, low };
  }, [risks]);

  if (loading) return <p className="muted">Загрузка рисков…</p>;

  if (error) {
    return (
      <>
        <div className="form-error">{error}</div>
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
        <h1>Риски проекта</h1>
        {analysisId && (
          <span className="muted" title={analysisId}>
            Анализ создан
          </span>
        )}
      </div>

      {risks.length === 0 ? (
        <div className="empty-state">
          <p>Рисков пока нет.</p>
          <Link to={`/projects/${projectId}/questionnaire`} className="btn">
            Пройти анкету
          </Link>
        </div>
      ) : (
        <>
          <div className="risk-stats">
            <span className="stat stat-high">
              Высоких: {stats.high}
            </span>
            <span className="stat stat-medium">
              Средних: {stats.medium}
            </span>
            <span className="stat stat-low">Низких: {stats.low}</span>
            <span className="stat">Всего: {risks.length}</span>
          </div>

          <div className="risks-layout">
            <div className="risks-matrix-col">
              <RiskMatrix
                risks={risks}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </div>
            <div className="risks-list-col">
              <RiskList
                risks={risks}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onUpdate={onUpdate}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteProject, getProject } from '../api/projects';
import { listProjectRisks, updateRisk } from '../api/risks';
import {
  deleteMatrixPoint,
  getProjectMatrix,
  updateMatrixItem,
} from '../api/matrix';
import { listProjectSolutions } from '../api/solutions';
import { ApiError } from '../api/client';
import RiskMatrix from '../components/RiskMatrix';
import RiskList from '../components/RiskList';
import MatrixBoard from '../components/MatrixBoard';
import MatrixPointModal from '../components/MatrixPointModal';
import RiskFormModal from '../components/RiskFormModal';
import ConcernModal from '../components/ConcernModal';
import CalendarTimeline from '../components/CalendarTimeline';
import HistoryPanel from '../components/HistoryPanel';
import { SWOT_QUADRANTS, PEST_QUADRANTS } from '../constants/matrices';
import { SPHERE_LABELS, STATUS_LABELS } from '../constants/labels';
import type {
  MatrixCategory,
  MatrixGroup,
  ProjectResponse,
  RiskResponse,
  RiskSolution,
  RiskUpdate,
} from '../types/api';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [matrix, setMatrix] = useState<MatrixGroup>({
    swot: [],
    pest: [],
    analysis_id: null,
  });
  const [solutions, setSolutions] = useState<RiskSolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRiskId, setSelectedRiskId] = useState<string | null>(null);

  const [riskFormOpen, setRiskFormOpen] = useState(false);
  const [concernOpen, setConcernOpen] = useState(false);
  const [pointModal, setPointModal] = useState<{
    category: MatrixCategory;
    label: string;
  } | null>(null);

  const reloadAll = async () => {
    if (!id) return;
    const [pR, rR, mR, sR] = await Promise.allSettled([
      getProject(id),
      listProjectRisks(id),
      getProjectMatrix(id),
      listProjectSolutions(id),
    ]);
    if (pR.status === 'fulfilled') setProject(pR.value);
    if (rR.status === 'fulfilled') {
      setRisks(rR.value);
      if (rR.value.length > 0 && !selectedRiskId) {
        setSelectedRiskId(rR.value[0].id);
      }
    }
    if (mR.status === 'fulfilled') setMatrix(mR.value);
    if (sR.status === 'fulfilled') setSolutions(sR.value);
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.allSettled([
      getProject(id),
      listProjectRisks(id),
      getProjectMatrix(id),
      listProjectSolutions(id),
    ])
      .then(([pR, rR, mR, sR]) => {
        if (pR.status === 'rejected') {
          setError(
            pR.reason instanceof ApiError
              ? pR.reason.message
              : 'Не удалось загрузить проект',
          );
          return;
        }
        setProject(pR.value);
        if (rR.status === 'fulfilled') {
          setRisks(rR.value);
          if (rR.value.length > 0) setSelectedRiskId(rR.value[0].id);
        }
        if (mR.status === 'fulfilled') setMatrix(mR.value);
        if (sR.status === 'fulfilled') setSolutions(sR.value);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onMoveMatrixItem = async (
    itemId: string,
    newCat: MatrixCategory,
  ) => {
    try {
      await updateMatrixItem(itemId, { display_category: newCat });
      await reloadAll();
    } catch (err) {
      alert(
        err instanceof ApiError ? err.message : 'Не удалось переместить',
      );
    }
  };

  const onEditMatrixText = async (itemId: string, newText: string) => {
    try {
      await updateMatrixItem(itemId, { text: newText });
      await reloadAll();
    } catch (err) {
      alert(
        err instanceof ApiError ? err.message : 'Не удалось сохранить',
      );
    }
  };

  const onDeletePoint = async (itemId: string) => {
    if (
      !confirm('Удалить пункт? Риски, созданные из него, останутся.')
    )
      return;
    try {
      await deleteMatrixPoint(itemId);
      await reloadAll();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось удалить');
    }
  };

  const onUpdateRisk = async (riskId: string, patch: RiskUpdate) => {
    if (!id) return;
    const updated = await updateRisk(id, riskId, patch);
    setRisks((prev) => prev.map((r) => (r.id === riskId ? updated : r)));
  };

  const onDelete = async () => {
    if (!project) return;
    if (!confirm(`Удалить проект «${project.name}»?`)) return;
    try {
      await deleteProject(project.id);
      navigate('/projects');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось удалить');
    }
  };

  const riskStats = useMemo(() => {
    const high = risks.filter((r) => r.priority === 'high').length;
    const medium = risks.filter((r) => r.priority === 'medium').length;
    const low = risks.filter((r) => r.priority === 'low').length;
    return { high, medium, low };
  }, [risks]);

  // В календаре — только активные и просроченные (завершённые в истории)
  const calendarSolutions = useMemo(
    () => solutions.filter((s) => s.status !== 'completed'),
    [solutions],
  );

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
        <Link
          to={`/projects/${project.id}/questionnaire`}
          className="btn"
        >
          {matrix.swot.length + matrix.pest.length > 0
            ? 'Пройти анкету заново'
            : 'Пройти анкету рисков'}
        </Link>
        <Link
          to={`/projects/${project.id}/report`}
          className="btn btn-secondary"
        >
          Отчёт
        </Link>
        <button className="btn btn-danger" onClick={onDelete}>
          Удалить проект
        </button>
      </div>

      {/* === КАЛЕНДАРЬ + ИСТОРИЯ === */}
      <div className="calendar-layout">
        <div className="calendar-col">
          <h2 className="section-title">Календарь планов</h2>
          <CalendarTimeline
            projectId={project.id}
            solutions={calendarSolutions}
          />
        </div>
        <div className="history-col">
          <h2 className="section-title">История</h2>
          <HistoryPanel projectId={project.id} solutions={solutions} />
        </div>
      </div>

      {/* === SWOT === */}
      <h2 className="section-title">SWOT-анализ</h2>
      <MatrixBoard
        title=""
        quadrants={SWOT_QUADRANTS}
        items={matrix.swot}
        onMove={onMoveMatrixItem}
        onEditText={onEditMatrixText}
        onAdd={(cat, label) => setPointModal({ category: cat, label })}
        onDelete={onDeletePoint}
      />

      {/* === PEST === */}
      <h2 className="section-title">PEST-анализ</h2>
      <MatrixBoard
        title=""
        quadrants={PEST_QUADRANTS}
        items={matrix.pest}
        onMove={onMoveMatrixItem}
        onEditText={onEditMatrixText}
        onAdd={(cat, label) => setPointModal({ category: cat, label })}
        onDelete={onDeletePoint}
      />

      {/* === МАТРИЦА РИСКОВ === */}
      <div className="section-header">
        <h2 className="section-title">Матрица рисков</h2>
        <div className="section-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setConcernOpen(true)}
          >
            Поделиться переживанием
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setRiskFormOpen(true)}
          >
            + Добавить риск
          </button>
        </div>
      </div>

      {risks.length === 0 ? (
        <div className="empty-state">
          <p>
            Рисков пока нет. Пройдите анкету, добавьте риск вручную или
            поделитесь переживанием.
          </p>
        </div>
      ) : (
        <>
          <div className="risk-stats">
            <span className="stat stat-high">
              Высоких: {riskStats.high}
            </span>
            <span className="stat stat-medium">
              Средних: {riskStats.medium}
            </span>
            <span className="stat stat-low">Низких: {riskStats.low}</span>
            <span className="stat">Всего: {risks.length}</span>
          </div>

          <div className="risks-layout">
            <div className="risks-matrix-col">
              <RiskMatrix
                risks={risks}
                selectedId={selectedRiskId}
                onSelect={setSelectedRiskId}
              />
            </div>
            <div className="risks-list-col">
              <RiskList
                projectId={project.id}
                risks={risks}
                selectedId={selectedRiskId}
                onSelect={setSelectedRiskId}
                onUpdate={onUpdateRisk}
              />
            </div>
          </div>
        </>
      )}

      {riskFormOpen && (
        <RiskFormModal
          projectId={project.id}
          onClose={() => setRiskFormOpen(false)}
          onCreated={(risk) => {
            setRisks((prev) => [risk, ...prev]);
            setSelectedRiskId(risk.id);
          }}
        />
      )}

      {concernOpen && (
        <ConcernModal
          projectId={project.id}
          onClose={() => setConcernOpen(false)}
          onGenerated={(newRisks) => {
            setRisks((prev) => [...newRisks, ...prev]);
            if (newRisks.length > 0) setSelectedRiskId(newRisks[0].id);
          }}
        />
      )}

      {pointModal && (
        <MatrixPointModal
          projectId={project.id}
          category={pointModal.category}
          categoryLabel={pointModal.label}
          onClose={() => setPointModal(null)}
          onCreated={async () => {
            await reloadAll();
          }}
        />
      )}
    </>
  );
}
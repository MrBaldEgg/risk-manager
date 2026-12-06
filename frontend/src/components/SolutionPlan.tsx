import { useState } from 'react';
import { ApiError } from '../api/client';
import { deleteSolution, updateSolutionStep } from '../api/solutions';
import type { RiskSolution } from '../types/api';

interface Props {
  projectId: string;
  solution: RiskSolution;
  onChange: (solution: RiskSolution) => void;
  onDeleted: (id: string) => void;
}

function daysLeft(endDate: string): number {
  const end = new Date(endDate).getTime();
  const now = Date.now();
  return Math.ceil((end - now) / (1000 * 60 * 60 * 24));
}

function statusColor(solution: RiskSolution): 'green' | 'yellow' | 'red' {
  if (solution.status === 'overdue') return 'red';
  if (solution.status === 'completed') return 'green';
  const total =
    (new Date(solution.end_date).getTime() -
      new Date(solution.start_date).getTime()) /
    (1000 * 60 * 60 * 24);
  const left = daysLeft(solution.end_date);
  if (total <= 0) return 'red';
  const pct = left / total;
  if (pct > 0.4) return 'green';
  if (pct > 0.1) return 'yellow';
  return 'red';
}

export default function SolutionPlan({
  projectId,
  solution,
  onChange,
  onDeleted,
}: Props) {
  const [busyStepId, setBusyStepId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const completedCount = solution.steps.filter(
    (s) => s.completed_at,
  ).length;
  const totalSteps = solution.steps.length;
  const progress =
    totalSteps === 0 ? 0 : (completedCount / totalSteps) * 100;
  const color = statusColor(solution);
  const left = daysLeft(solution.end_date);

  const toggleStep = async (stepId: string, completed: boolean) => {
    setBusyStepId(stepId);
    try {
      const updated = await updateSolutionStep(
        projectId,
        solution.id,
        stepId,
        { completed },
      );
      onChange(updated);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось обновить шаг');
    } finally {
      setBusyStepId(null);
    }
  };

  const onDelete = async () => {
    if (!confirm(`Удалить план «${solution.title}»?`)) return;
    setDeleting(true);
    try {
      await deleteSolution(projectId, solution.id);
      onDeleted(solution.id);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось удалить');
      setDeleting(false);
    }
  };

  return (
    <div className={`solution-plan solution-plan-${color}`}>
      <div className="solution-plan-header">
        <h3>{solution.title}</h3>
        <button
          type="button"
          className="solution-plan-delete"
          onClick={onDelete}
          disabled={deleting}
          title="Удалить план"
        >
          ×
        </button>
      </div>

      <div className="solution-plan-meta">
        <span>
          {new Date(solution.start_date).toLocaleDateString('ru-RU')} —{' '}
          {new Date(solution.end_date).toLocaleDateString('ru-RU')}
        </span>
        <span className={`solution-plan-left solution-plan-left-${color}`}>
          {solution.status === 'completed'
            ? 'Выполнен'
            : solution.status === 'overdue'
            ? `Просрочен на ${Math.abs(left)} дн.`
            : `Осталось ${left} дн.`}
        </span>
      </div>

      <div className="solution-plan-progress">
        <div
          className={`solution-plan-progress-fill solution-plan-progress-${color}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <ul className="solution-plan-steps">
        {solution.steps.map((step) => {
          const isDone = !!step.completed_at;
          const busy = busyStepId === step.id;
          return (
            <li
              key={step.id}
              className={`solution-plan-step ${isDone ? 'done' : ''}`}
            >
              <label>
                <input
                  type="checkbox"
                  checked={isDone}
                  disabled={busy}
                  onChange={(e) => toggleStep(step.id, e.target.checked)}
                />
                <span className="step-title">{step.title}</span>
                <span className="step-due">
                  к {new Date(step.due_date).toLocaleDateString('ru-RU')}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
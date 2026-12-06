import { Link } from 'react-router-dom';
import type { RiskSolution } from '../types/api';

interface Props {
  projectId: string;
  solutions: RiskSolution[];
}

export default function HistoryPanel({ projectId, solutions }: Props) {
  const items = solutions
    .filter((s) => s.status === 'completed' || s.status === 'overdue')
    .sort((a, b) => {
      const aDate = a.completed_at ?? a.end_date;
      const bDate = b.completed_at ?? b.end_date;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });

  if (items.length === 0) {
    return (
      <p className="muted" style={{ fontSize: '0.88rem' }}>
        Завершённых или просроченных планов пока нет.
      </p>
    );
  }

  return (
    <ul className="history-list">
      {items.map((s) => {
        const isCompleted = s.status === 'completed';
        const dateStr = isCompleted
          ? s.completed_at
            ? new Date(s.completed_at).toLocaleDateString('ru-RU')
            : '—'
          : new Date(s.end_date).toLocaleDateString('ru-RU');

        return (
          <li key={s.id}>
            <Link
              to={`/projects/${projectId}/risks/${s.risk_id}`}
              className="history-item"
            >
              <span
                className={`history-icon history-icon-${
                  isCompleted ? 'completed' : 'overdue'
                }`}
              >
                {isCompleted ? '✓' : '✗'}
              </span>
              <span className="history-text">
                <span className="history-title">{s.title}</span>
                <span className="history-meta">
                  {isCompleted ? 'Завершён ' : 'Просрочен '}
                  {dateStr}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
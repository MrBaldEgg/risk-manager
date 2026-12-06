import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { RiskSolution } from '../types/api';

interface Props {
  projectId: string;
  solutions: RiskSolution[];
}

function colorFor(s: RiskSolution): 'green' | 'yellow' | 'red' {
  if (s.status === 'overdue') return 'red';
  if (s.status === 'completed') return 'green';
  const start = new Date(s.start_date).getTime();
  const end = new Date(s.end_date).getTime();
  const now = Date.now();
  const total = end - start;
  if (total <= 0) return 'red';
  const left = end - now;
  const pct = left / total;
  if (pct > 0.4) return 'green';
  if (pct > 0.1) return 'yellow';
  return 'red';
}

export default function CalendarTimeline({ projectId, solutions }: Props) {
  const layout = useMemo(() => {
    if (solutions.length === 0) return null;

    const starts = solutions.map((s) => new Date(s.start_date).getTime());
    const ends = solutions.map((s) => new Date(s.end_date).getTime());
    const minStart = Math.min(...starts);
    const maxEnd = Math.max(...ends);
    const totalMs = maxEnd - minStart;
    if (totalMs <= 0) return null;

    const now = Date.now();
    const todayPct = ((now - minStart) / totalMs) * 100;

    const months: { label: string; leftPct: number }[] = [];
    const cursor = new Date(minStart);
    cursor.setDate(1);
    while (cursor.getTime() <= maxEnd) {
      const monthStart = Math.max(cursor.getTime(), minStart);
      months.push({
        label: cursor.toLocaleDateString('ru-RU', { month: 'short' }),
        leftPct: ((monthStart - minStart) / totalMs) * 100,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    return { minStart, totalMs, todayPct, months };
  }, [solutions]);

  if (!layout) {
    return (
      <p className="muted">
        Активных планов нет. Выберите типовое решение на странице риска.
      </p>
    );
  }

  return (
    <div className="calendar">
      <div className="calendar-header-row">
        <div className="calendar-row-label" />
        <div className="calendar-months">
          {layout.months.map((m, i) => (
            <span
              key={i}
              className="calendar-month"
              style={{ left: `${m.leftPct}%` }}
            >
              {m.label}
            </span>
          ))}
        </div>
      </div>

      {solutions.map((s) => {
        const sStart = new Date(s.start_date).getTime();
        const sEnd = new Date(s.end_date).getTime();
        const leftPct = ((sStart - layout.minStart) / layout.totalMs) * 100;
        const widthPct = Math.max(
          ((sEnd - sStart) / layout.totalMs) * 100,
          1.5,
        );
        const color = colorFor(s);
        const showToday =
          layout.todayPct >= 0 && layout.todayPct <= 100;

        return (
          <Link
            key={s.id}
            to={`/projects/${projectId}/risks/${s.risk_id}`}
            className="calendar-row"
            title={`${s.title}: ${s.start_date} → ${s.end_date}`}
          >
            <div className="calendar-row-label">{s.title}</div>
            <div className="calendar-row-track">
              {showToday && (
                <div
                  className="calendar-today"
                  style={{ left: `${layout.todayPct}%` }}
                />
              )}
              <div
                className={`calendar-bar calendar-bar-${color}`}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
              >
                <span className="calendar-bar-dates">
                  {new Date(s.start_date).toLocaleDateString('ru-RU', {
                    day: '2-digit',
                    month: 'short',
                  })}
                  {' — '}
                  {new Date(s.end_date).toLocaleDateString('ru-RU', {
                    day: '2-digit',
                    month: 'short',
                  })}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
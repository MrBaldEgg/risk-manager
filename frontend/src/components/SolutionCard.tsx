import type { SolutionTemplate } from '../types/api';

interface Props {
  template: SolutionTemplate;
  onSelect: (template: SolutionTemplate) => void;
}

export default function SolutionCard({ template, onSelect }: Props) {
  return (
    <div className="solution-card">
      <div className="solution-card-body">
        <h3>{template.title}</h3>
        {template.description && (
          <p className="solution-desc">{template.description}</p>
        )}
        <div className="solution-meta">
          <span className="solution-duration">
            ⏱ {template.duration_days} дней
          </span>
          <span className="muted">
            {template.steps.length} шагов
          </span>
        </div>
      </div>
      <button className="btn" onClick={() => onSelect(template)}>
        Выбрать
      </button>
    </div>
  );
}
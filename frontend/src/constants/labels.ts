import type { BusinessSphere, ProjectStatus } from '../types/api';
import type { RiskCategory, RiskPriority } from '../types/api';

export const SPHERE_LABELS: Record<BusinessSphere, string> = {
  retail: 'Розничная торговля',
  services: 'Услуги',
  production: 'Производство',
  it: 'ИТ',
  construction: 'Строительство',
  logistics: 'Логистика',
  finance: 'Финансы',
  other: 'Другое',
};

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'Черновик',
  in_analysis: 'В анализе',
  completed: 'Завершён',
  archived: 'Архив',
};

export const QUESTION_CATEGORY_LABELS: Record<string, string> = {
  SWOT_STRENGTH: 'SWOT · Сильные стороны',
  SWOT_WEAKNESS: 'SWOT · Слабые стороны',
  SWOT_OPPORTUNITY: 'SWOT · Возможности',
  SWOT_THREAT: 'SWOT · Угрозы',
  PEST_POLITICAL: 'PEST · Политические',
  PEST_ECONOMIC: 'PEST · Экономические',
  PEST_SOCIAL: 'PEST · Социальные',
  PEST_TECHNOLOGICAL: 'PEST · Технологические',
};

export function categoryLabel(category: string): string {
  return QUESTION_CATEGORY_LABELS[category] ?? category;
}

export const RISK_CATEGORY_LABELS: Record<RiskCategory, string> = {
  operational: 'Операционный',
  financial: 'Финансовый',
  personnel: 'Кадровый',
  legal: 'Правовой',
  market: 'Рыночный',
  reputational: 'Репутационный',
  it: 'ИТ-риск',
};

export const RISK_PRIORITY_LABELS: Record<RiskPriority, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
};

export function priorityColor(priority: RiskPriority | null | undefined): string {
  switch (priority) {
    case 'high':
      return '#dc2626';
    case 'medium':
      return '#f59e0b';
    case 'low':
      return '#10b981';
    default:
      return '#9ca3af';
  }
}

/** Цвет ячейки фона матрицы по произведению P × I */
export function cellColor(product: number): string {
  if (product <= 4) return '#d1fae5'; // зелёный
  if (product <= 9) return '#fef3c7'; // жёлтый
  return '#fee2e2'; // красный
}
import type { MatrixCategory } from '../types/api';
import type { QuadrantConfig } from '../components/MatrixBoard';

export const SWOT_QUADRANTS: QuadrantConfig[] = [
  { key: 'swot_strength' as MatrixCategory, label: 'Сильные стороны', color: '#10b981' },
  { key: 'swot_weakness' as MatrixCategory, label: 'Слабые стороны', color: '#ef4444' },
  { key: 'swot_opportunity' as MatrixCategory, label: 'Возможности', color: '#3b82f6' },
  { key: 'swot_threat' as MatrixCategory, label: 'Угрозы', color: '#f59e0b' },
];

export const PEST_QUADRANTS: QuadrantConfig[] = [
  { key: 'pest_political' as MatrixCategory, label: 'Политические', color: '#8b5cf6' },
  { key: 'pest_economic' as MatrixCategory, label: 'Экономические', color: '#06b6d4' },
  { key: 'pest_social' as MatrixCategory, label: 'Социальные', color: '#ec4899' },
  { key: 'pest_technological' as MatrixCategory, label: 'Технологические', color: '#14b8a6' },
];
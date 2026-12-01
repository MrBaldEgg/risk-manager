import type { BusinessSphere, ProjectStatus } from '../types/api';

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
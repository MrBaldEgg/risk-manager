import { apiRequest } from './client';
import type { MatrixCategory, MatrixGroup, MatrixItem } from '../types/api';

export async function getProjectMatrix(projectId: string): Promise<MatrixGroup> {
  return apiRequest<MatrixGroup>(`/api/v1/projects/${projectId}/matrix`);
}

export async function createMatrixPoint(
  projectId: string,
  payload: { category: MatrixCategory; text: string },
): Promise<MatrixItem> {
  return apiRequest<MatrixItem>(
    `/api/v1/projects/${projectId}/matrix/points`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
}

export async function updateMatrixItem(
  pointId: string,
  patch: { text?: string; display_category?: MatrixCategory },
): Promise<MatrixItem> {
  return apiRequest<MatrixItem>(
    `/api/v1/projects/matrix/points/${pointId}`,
    { method: 'PATCH', body: JSON.stringify(patch) },
  );
}

export async function deleteMatrixPoint(pointId: string): Promise<void> {
  return apiRequest<void>(
    `/api/v1/projects/matrix/points/${pointId}`,
    { method: 'DELETE' },
  );
}
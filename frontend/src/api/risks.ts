import { apiRequest } from './client';
import type { RiskResponse, RiskUpdate } from '../types/api';

export async function listProjectRisks(
  projectId: string,
): Promise<RiskResponse[]> {
  return apiRequest<RiskResponse[]>(`/api/v1/projects/${projectId}/risks/`);
}

export async function updateRisk(
  projectId: string,
  riskId: string,
  payload: RiskUpdate,
): Promise<RiskResponse> {
  return apiRequest<RiskResponse>(
    `/api/v1/projects/${projectId}/risks/${riskId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteRisk(
  projectId: string,
  riskId: string,
): Promise<void> {
  return apiRequest<void>(
    `/api/v1/projects/${projectId}/risks/${riskId}`,
    { method: 'DELETE' },
  );
}
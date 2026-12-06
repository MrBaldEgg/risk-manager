import { apiRequest } from './client';
import type { RiskResponse, RiskUpdate } from '../types/api';
import type { RiskCategory } from '../types/api';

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


export interface RiskCreatePayload {
  title: string;
  description?: string | null;
  category?: RiskCategory;
  probability?: number;
  impact?: number;
  project_id: string;
}

export async function createRisk(
  projectId: string,
  payload: RiskCreatePayload,
): Promise<RiskResponse> {
  return apiRequest<RiskResponse>(`/api/v1/projects/${projectId}/risks/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface ConcernResult {
  analysis_id: string;
  risks: RiskResponse[];
}

export async function submitConcern(
  projectId: string,
  text: string,
): Promise<ConcernResult> {
  return apiRequest<ConcernResult>(
    `/api/v1/projects/${projectId}/risks/concern`,
    { method: 'POST', body: JSON.stringify({ text }) },
  );
}

export async function getRisk(
  projectId: string,
  riskId: string,
): Promise<RiskResponse> {
  return apiRequest<RiskResponse>(
    `/api/v1/projects/${projectId}/risks/${riskId}`,
  );
}
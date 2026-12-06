import { apiRequest } from './client';
import type {
  RiskSolution,
  SolutionTemplate,
  UpdateSolutionPayload,
  UpdateSolutionStepPayload,
} from '../types/api';

export async function getRecommendations(
  projectId: string,
  riskId: string,
): Promise<SolutionTemplate[]> {
  return apiRequest<SolutionTemplate[]>(
    `/api/v1/projects/${projectId}/risks/${riskId}/recommendations`,
  );
}

export async function createSolution(
  projectId: string,
  riskId: string,
  templateId: string,
  startDate?: string,
): Promise<RiskSolution> {
  return apiRequest<RiskSolution>(
    `/api/v1/projects/${projectId}/risks/${riskId}/solutions`,
    {
      method: 'POST',
      body: JSON.stringify({ template_id: templateId, start_date: startDate }),
    },
  );
}

export async function listRiskSolutions(
  projectId: string,
  riskId: string,
): Promise<RiskSolution[]> {
  return apiRequest<RiskSolution[]>(
    `/api/v1/projects/${projectId}/risks/${riskId}/solutions`,
  );
}

export async function listProjectSolutions(
  projectId: string,
): Promise<RiskSolution[]> {
  return apiRequest<RiskSolution[]>(
    `/api/v1/projects/${projectId}/solutions`,
  );
}

export async function updateSolution(
  projectId: string,
  solutionId: string,
  payload: UpdateSolutionPayload,
): Promise<RiskSolution> {
  return apiRequest<RiskSolution>(
    `/api/v1/projects/${projectId}/solutions/${solutionId}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
  );
}

export async function updateSolutionStep(
  projectId: string,
  solutionId: string,
  stepId: string,
  payload: UpdateSolutionStepPayload,
): Promise<RiskSolution> {
  return apiRequest<RiskSolution>(
    `/api/v1/projects/${projectId}/solutions/${solutionId}/steps/${stepId}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
  );
}

export async function deleteSolution(
  projectId: string,
  solutionId: string,
): Promise<void> {
  return apiRequest<void>(
    `/api/v1/projects/${projectId}/solutions/${solutionId}`,
    { method: 'DELETE' },
  );
}
import { apiRequest } from './client';
import type {
  ProjectCreate,
  ProjectResponse,
  ProjectUpdate,
} from '../types/api';

export async function listProjects(): Promise<ProjectResponse[]> {
  return apiRequest<ProjectResponse[]>('/api/v1/projects/');
}

export async function getProject(id: string): Promise<ProjectResponse> {
  return apiRequest<ProjectResponse>(`/api/v1/projects/${id}`);
}

export async function createProject(
  payload: ProjectCreate,
): Promise<ProjectResponse> {
  return apiRequest<ProjectResponse>('/api/v1/projects/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProject(
  id: string,
  payload: ProjectUpdate,
): Promise<ProjectResponse> {
  return apiRequest<ProjectResponse>(`/api/v1/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/projects/${id}`, { method: 'DELETE' });
}
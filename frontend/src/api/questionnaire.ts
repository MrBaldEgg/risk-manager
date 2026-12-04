import { apiRequest } from './client';
import type {
  AnalysisResponse,
  AnswerCreate,
  QuestionResponse,
  SubmitRequest,
} from '../types/api';

export async function getQuestions(): Promise<QuestionResponse[]> {
  return apiRequest<QuestionResponse[]>('/api/v1/questionnaire/questions');
}

export async function submitQuestionnaire(
  projectId: string,
  answers: AnswerCreate[],
): Promise<AnalysisResponse> {
  const payload: SubmitRequest = { project_id: projectId, answers };
  return apiRequest<AnalysisResponse>('/api/v1/questionnaire/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
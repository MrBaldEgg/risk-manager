export type UserRole = 'admin' | 'entrepreneur' | 'guest';

export interface UserCreate {
  email: string;
  password: string;
  full_name?: string;
  company_name?: string;
  phone?: string;
}

export interface UserLogin {
  email: string;
  password: string;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  last_login?: string | null;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export type BusinessSphere =
  | 'retail'
  | 'services'
  | 'production'
  | 'it'
  | 'construction'
  | 'logistics'
  | 'finance'
  | 'other';

export type ProjectStatus =
  | 'draft'
  | 'in_analysis'
  | 'completed'
  | 'archived';

export interface ProjectCreate {
  name: string;
  description?: string | null;
  sphere?: BusinessSphere;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  sphere?: BusinessSphere;
  status?: ProjectStatus;
}

export interface ProjectResponse {
  id: string;
  owner_id: string;
  name: string;
  description?: string | null;
  sphere: BusinessSphere;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface QuestionResponse {
  id: string;
  text: string;
  category: string;
  order: number;
  is_required: boolean;
  hint?: string | null;
}

export interface AnswerCreate {
  question_id: string;
  text: string;
}

export interface SubmitRequest {
  project_id: string;
  answers: AnswerCreate[];
}

export interface AnalysisResponse {
  id: string;
  status: string;
  user_id: string;
  project_id: string;
  created_at: string;
  updated_at: string;
}

export type RiskCategory =
  | 'operational'
  | 'financial'
  | 'personnel'
  | 'legal'
  | 'market'
  | 'reputational'
  | 'it';

export type RiskPriority = 'low' | 'medium' | 'high';

export interface RiskResponse {
  id: string;
  project_id: string;
  title: string;
  description?: string | null;
  category: RiskCategory;
  probability: number;
  impact: number;
  priority?: RiskPriority | null;
  created_at: string;
  updated_at: string;
}

export interface RiskUpdate {
  title?: string;
  description?: string | null;
  category?: RiskCategory;
  probability?: number;
  impact?: number;
}

export type MatrixCategory =
  | 'swot_strength'
  | 'swot_weakness'
  | 'swot_opportunity'
  | 'swot_threat'
  | 'pest_political'
  | 'pest_economic'
  | 'pest_social'
  | 'pest_technological';

export interface MatrixItem {
  id: string;
  text: string;
  category: MatrixCategory;
  original_category: string;
  question_id: string;
  order: number;
}

export interface MatrixGroup {
  swot: MatrixItem[];
  pest: MatrixItem[];
  analysis_id: string | null;
}

export interface MatrixItemCreate {
  category: MatrixCategory;
  text: string;
}

export type RiskSolutionStatus = 'active' | 'completed' | 'overdue';

export interface SolutionStepTemplate {
  id: string;
  order: number;
  title: string;
  offset_days: number;
}

export interface SolutionTemplate {
  id: string;
  risk_category: string;
  business_sphere?: string | null;
  title: string;
  description?: string | null;
  duration_days: number;
  steps: SolutionStepTemplate[];
}

export interface RiskSolutionStep {
  id: string;
  order: number;
  title: string;
  due_date: string;
  completed_at?: string | null;
}

export interface RiskSolution {
  id: string;
  risk_id: string;
  risk_title?: string | null;
  template_id?: string | null;
  title: string;
  start_date: string;
  end_date: string;
  status: RiskSolutionStatus;
  completed_at?: string | null;
  steps: RiskSolutionStep[];
}

export interface UpdateSolutionStepPayload {
  title?: string;
  due_date?: string;
  completed?: boolean;
}

export interface UpdateSolutionPayload {
  title?: string;
  start_date?: string;
  end_date?: string;
}
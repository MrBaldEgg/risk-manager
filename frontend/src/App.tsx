import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectCreatePage from './pages/ProjectCreatePage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import QuestionnairePage from './pages/QuestionnairePage';
import RisksPage from './pages/RisksPage';
import ReportPage from './pages/ReportPage';
import RiskDetailPage from './pages/RiskDetailPage';
import './App.css';

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/projects"
            element={
              <Protected>
                <ProjectsPage />
              </Protected>
            }
          />
          <Route
            path="/projects/new"
            element={
              <Protected>
                <ProjectCreatePage />
              </Protected>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <Protected>
                <ProjectDetailPage />
              </Protected>
            }
          />
          <Route
            path="/projects/:id/questionnaire"
            element={
              <Protected>
                <QuestionnairePage />
              </Protected>
            }
          />
          <Route
            path="/projects/:id/report"
            element={
              <Protected>
                <ReportPage />
              </Protected>
            }
          />
          <Route
            path="/projects/:id/risks/:riskId"
            element={
              <Protected>
                <RiskDetailPage />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/projects" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
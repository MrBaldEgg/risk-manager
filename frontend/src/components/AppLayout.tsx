import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">АСУР-МП</span>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <ThemeToggle /> 
          <span className="user-info">
            {user?.email}
            <button onClick={logout} className="btn-link" style={{ marginLeft: '1rem' }}>
              Выйти
            </button>
          </span>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
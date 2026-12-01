import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">АСУР-МП</span>
        <span className="user-info">
          {user?.email}
          <button onClick={logout} className="btn-link">
            Выйти
          </button>
        </span>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
import { useEffect, useState } from 'react';

const MoonIcon = () => (
  <svg viewBox="0 0 24 24" fill="#f2f3f5" width="14" height="14">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="#fbbf24" width="14" height="14">
    <circle cx="12" cy="12" r="5" />
    <path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export default function ThemeToggle() {
  const [theme, setTheme] = useState<string>(
    () => localStorage.getItem('theme') || 'dark'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <button
      onClick={toggleTheme}
      className="theme-switch"
      title={theme === 'dark' ? 'Включить светлую тему' : 'Включить темную тему'}
      aria-label="Переключатель темы"
    >
      <div className={`switch-thumb ${theme}`}>
        {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
      </div>
    </button>
  );
}
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { register } from '../api/auth';
import { ApiError } from '../api/client';
import ThemeToggle from '../components/ThemeToggle';

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    company_name: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (field: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => setForm({ ...form, [field]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        email: form.email,
        password: form.password,
        full_name: form.full_name || undefined,
        company_name: form.company_name || undefined,
      });
      await login(form.email, form.password);
      navigate('/projects');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Не удалось зарегистрироваться',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem' }}>
        <ThemeToggle />
      </div>
      <form onSubmit={onSubmit} className="auth-form">
        <h1>Регистрация</h1>
        {error && <div className="form-error">{error}</div>}

        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={onChange('email')}
            required
            autoComplete="email"
          />
        </label>

        <label>
          Пароль (минимум 8 символов)
          <input
            type="password"
            value={form.password}
            onChange={onChange('password')}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </label>

        <label>
          Ваше имя
          <input
            type="text"
            value={form.full_name}
            onChange={onChange('full_name')}
            autoComplete="name"
          />
        </label>

        <label>
          Название компании
          <input
            type="text"
            value={form.company_name}
            onChange={onChange('company_name')}
            autoComplete="organization"
          />
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
        </button>

        <p className="auth-switch">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </div>
  );
}
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username.trim(), password);
      navigate('/events');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border">
        <h1 className="text-2xl font-bold text-slate-900">Вход в сервис</h1>
        <p className="mt-1 text-sm text-slate-500">Организация мини-корпоративов службы</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Логин</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Пароль</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Вход...' : 'Войти'}
          </button>
        </form>

        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <div className="font-semibold mb-1">Тестовые аккаунты:</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setUsername('admin'); setPassword('admin'); }}
              className="rounded border bg-white px-2 py-1 hover:bg-slate-100"
            >
              admin / admin
            </button>
            <button
              type="button"
              onClick={() => { setUsername('ivan'); setPassword('123'); }}
              className="rounded border bg-white px-2 py-1 hover:bg-slate-100"
            >
              ivan / 123
            </button>
            <button
              type="button"
              onClick={() => { setUsername('elena'); setPassword('123'); }}
              className="rounded border bg-white px-2 py-1 hover:bg-slate-100"
            >
              elena / 123
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

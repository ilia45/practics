import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/events" className="flex items-center gap-2 font-semibold text-indigo-600">
              <Calendar className="h-5 w-5" />
              Мини-корпоративы отдела
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link to="/events" className="hover:text-indigo-600">Мероприятия</Link>
              {user?.role === 'admin' && (
                <Link to="/admin" className="flex items-center gap-1 hover:text-indigo-600">
                  <Shield className="h-4 w-4" />
                  Админка
                </Link>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-600">
              {user?.fullName} ({user?.role === 'admin' ? 'Админ' : 'Сотрудник'})
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 rounded-lg border px-3 py-1.5 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" /> Выйти
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
};

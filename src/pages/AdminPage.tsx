import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit, Users } from 'lucide-react';
import { api } from '../api/client';
import { EventItem, EventProperty, Registration, Role, User } from '../types';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  title: '',
  description: '',
  eventDate: '',
  location: '',
  imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80',
  maxGuests: '' as string | number,
  properties: [{ key: 'Можно с детьми', value: 'Да' }] as EventProperty[],
};

const EMPTY_USER_FORM = {
  username: '',
  password: '',
  fullName: '',
  role: 'user' as Role,
};

export const AdminPage = () => {
  const { user: currentUser } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [eventError, setEventError] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [userMessage, setUserMessage] = useState('');
  const [userError, setUserError] = useState('');

  const loadAll = async () => {
    const [ev, rg, us] = await Promise.all([api.getEvents(), api.getRegistrations(), api.getUsers()]);
    setEvents(ev);
    setRegs(rg);
    setUsers(us);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventError('');

    const parsedMax = form.maxGuests === '' ? null : Number(form.maxGuests);
    if (parsedMax !== null && (!Number.isInteger(parsedMax) || parsedMax < 1)) {
      setEventError('Лимит мест должен быть целым числом больше 0 (или пустым).');
      return;
    }

    if (editingId && parsedMax !== null) {
      const currentRegsCount = regs.filter((r) => r.eventId === editingId).length;
      if (parsedMax < currentRegsCount) {
        setEventError(
          `Нельзя установить лимит ${parsedMax}: на мероприятие уже записано ${currentRegsCount} чел.`
        );
        return;
      }
    }

    const payload = {
      title: form.title,
      description: form.description,
      eventDate: form.eventDate,
      location: form.location,
      imageUrl: form.imageUrl.trim(),
      maxGuests: parsedMax,
      properties: form.properties.filter((p) => p.key.trim() && p.value.trim()),
    };

    try {
      if (editingId) await api.updateEvent(editingId, payload);
      else await api.createEvent(payload);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadAll();
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Не удалось сохранить мероприятие');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');
    setUserMessage('');

    const username = userForm.username.trim().toLowerCase();
    const fullName = userForm.fullName.trim();
    const password = userForm.password;

    if (!username || !fullName || !password) {
      setUserError('Заполните логин, ФИО и пароль.');
      return;
    }

    if (users.some((u) => u.username.toLowerCase() === username)) {
      setUserError(`Пользователь с логином «${username}» уже существует.`);
      return;
    }

    try {
      await api.createUser({
        username,
        password,
        fullName,
        role: userForm.role,
      });
      setUserForm(EMPTY_USER_FORM);
      setUserMessage(`Пользователь ${fullName} (${username}) добавлен.`);
      await loadAll();
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'Не удалось создать пользователя');
    }
  };

  const handleRoleChange = async (targetUser: User, nextRole: Role) => {
    if (targetUser.role === nextRole) return;
    setUserError('');
    setUserMessage('');
    try {
      await api.updateUserRole(targetUser.id, nextRole);
      setUserMessage(
        `Роль пользователя ${targetUser.fullName} изменена на ${nextRole === 'admin' ? 'администратор' : 'сотрудник'}.`
      );
      await loadAll();
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'Не удалось изменить роль');
    }
  };

  const handleDeleteUser = async (targetUser: User) => {
    if (targetUser.id === currentUser?.id) {
      setUserError('Нельзя удалить собственный аккаунт во время активной сессии.');
      return;
    }
    if (!confirm(`Удалить пользователя ${targetUser.fullName} (${targetUser.username})? Его записи на мероприятия также будут удалены.`)) return;
    setUserError('');
    setUserMessage('');
    try {
      await api.deleteUser(targetUser.id);
      setUserMessage(`Пользователь ${targetUser.fullName} удалён.`);
      await loadAll();
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'Не удалось удалить пользователя');
    }
  };

  const selectedRegs = regs.filter((r) => r.eventId === selectedEventId);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Панель администратора</h1>

      <form onSubmit={handleSubmit} className="rounded-2xl border bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold">
          {editingId ? 'Редактирование мероприятия' : 'Новое мероприятие'}
        </h2>
        {eventError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {eventError}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            required
            placeholder="Название"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            required
            type="datetime-local"
            value={form.eventDate}
            onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Место проведения"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            step={1}
            placeholder="Лимит мест (пусто = без лимита)"
            value={form.maxGuests}
            onChange={(e) => setForm({ ...form, maxGuests: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            placeholder="URL изображения"
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            required
            rows={3}
            placeholder="Описание"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Свойства</span>
            <button
              type="button"
              onClick={() => setForm({ ...form, properties: [...form.properties, { key: '', value: '' }] })}
              className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Добавить свойство
            </button>
          </div>
          {form.properties.map((prop, i) => (
            <div key={i} className="flex gap-2">
              <input
                placeholder="Свойство"
                value={prop.key}
                onChange={(e) => {
                  const next = [...form.properties];
                  next[i].key = e.target.value;
                  setForm({ ...form, properties: next });
                }}
                className="flex-1 rounded-lg border px-3 py-1.5 text-sm"
              />
              <input
                placeholder="Значение"
                value={prop.value}
                onChange={(e) => {
                  const next = [...form.properties];
                  next[i].value = e.target.value;
                  setForm({ ...form, properties: next });
                }}
                className="flex-1 rounded-lg border px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, properties: form.properties.filter((_, idx) => idx !== i) })
                }
                className="rounded-lg border px-2 text-red-500 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {editingId ? 'Сохранить изменения' : 'Создать мероприятие'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
                setEventError('');
              }}
              className="rounded-lg border px-4 py-2 text-sm hover:bg-slate-50"
            >
              Отмена
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3">Название</th>
              <th className="px-4 py-3">Дата</th>
              <th className="px-4 py-3">Записей</th>
              <th className="px-4 py-3 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="px-4 py-3 font-medium">{ev.title}</td>
                <td className="px-4 py-3 text-slate-600">
                  {new Date(ev.eventDate).toLocaleString('ru-RU')}
                </td>
                <td className="px-4 py-3">
                  {regs.filter((r) => r.eventId === ev.id).length}
                  {ev.maxGuests !== null ? ` / ${ev.maxGuests}` : ''}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    onClick={() => setSelectedEventId(ev.id)}
                    className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs hover:bg-slate-50"
                  >
                    <Users className="h-3.5 w-3.5" /> Участники
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(ev.id);
                      setEventError('');
                      setForm({
                        title: ev.title,
                        description: ev.description,
                        eventDate: ev.eventDate,
                        location: ev.location,
                        imageUrl: ev.imageUrl,
                        maxGuests: ev.maxGuests ?? '',
                        properties: ev.properties.length ? ev.properties : [{ key: '', value: '' }],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs hover:bg-slate-50"
                  >
                    <Edit className="h-3.5 w-3.5" /> Изменить
                  </button>
                  <button
                    onClick={async () => {
                      if (!confirm('Удалить мероприятие и все записи на него?')) return;
                      await api.deleteEvent(ev.id);
                      if (selectedEventId === ev.id) setSelectedEventId(null);
                      await loadAll();
                    }}
                    className="inline-flex items-center gap-1 rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedEventId && (
        <div className="rounded-2xl border bg-white p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">
              Записавшиеся на «{events.find((e) => e.id === selectedEventId)?.title}»
            </h3>
            <button
              onClick={() => setSelectedEventId(null)}
              className="text-xs text-slate-500 hover:underline"
            >
              Закрыть
            </button>
          </div>
          {selectedRegs.length === 0 ? (
            <p className="text-sm text-slate-500">Пока никто не записался.</p>
          ) : (
            <ul className="divide-y text-sm">
              {selectedRegs.map((reg) => {
                const u = users.find((x) => x.id === reg.userId);
                return (
                  <li key={reg.id} className="flex items-center justify-between py-2">
                    <div>
                      <span className="font-medium">{u?.fullName ?? `User #${reg.userId}`}</span>
                      {reg.comment && <span className="ml-2 text-slate-500">— {reg.comment}</span>}
                    </div>
                    <button
                      onClick={async () => {
                        await api.unregister(reg.id);
                        await loadAll();
                      }}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Снять
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="rounded-2xl border bg-white p-6 shadow-sm space-y-5">
        <h2 className="text-lg font-semibold">Управление пользователями</h2>
        <form onSubmit={handleCreateUser} className="grid gap-4 sm:grid-cols-2">
          <input
            required
            placeholder="Логин (например, maria)"
            value={userForm.username}
            onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="ФИО (например, Мария Соколова)"
            value={userForm.fullName}
            onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Пароль (не используйте 123 / admin)"
            value={userForm.password}
            onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <select
            value={userForm.role}
            onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Role })}
            className="rounded-lg border px-3 py-2 text-sm bg-white"
          >
            <option value="user">Сотрудник (user)</option>
            <option value="admin">Администратор (admin)</option>
          </select>
          <div className="sm:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Создать пользователя
            </button>
            {userError && <span className="text-sm text-red-600">{userError}</span>}
            {userMessage && <span className="text-sm text-emerald-700">{userMessage}</span>}
          </div>
        </form>

        <div className="border-t pt-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Текущие пользователи ({users.length})
          </h3>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">ФИО</th>
                  <th className="px-4 py-2.5">Логин</th>
                  <th className="px-4 py-2.5">Роль</th>
                  <th className="px-4 py-2.5 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-2.5 font-medium">
                        {u.fullName}
                        {isSelf && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                            вы
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{u.username}</td>
                      <td className="px-4 py-2.5">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value as Role)}
                          className="rounded-lg border bg-white px-2.5 py-1 text-xs"
                        >
                          <option value="user">Сотрудник (user)</option>
                          <option value="admin">Администратор (admin)</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Удалить
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

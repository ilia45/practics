import { EventItem, Registration, Role, User } from '../types';

const API_URL = 'http://localhost:3001';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`Ошибка API: ${res.status} ${res.statusText}`);
  return res.json();
}

export const api = {
  async login(username: string, password: string): Promise<User> {
    const normalizedUsername = username.trim().toLowerCase();
    const users = await request<User[]>('/users');
    const found = users.find(
      (u) => u.username.trim().toLowerCase() === normalizedUsername && u.password === password
    );
    if (!found) throw new Error('Неверный логин или пароль');
    const { password: _, ...safeUser } = found;
    return safeUser;
  },
  getUsers: () => request<User[]>('/users'),
  createUser: (data: Omit<User, 'id'>) =>
    request<User>('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUserRole: (id: string, role: Role) =>
    request<User>(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  deleteUser: (id: string) =>
    request<void>(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getEvents: () => request<EventItem[]>('/events'),
  getEvent: (id: string) => request<EventItem>(`/events/${id}`),
  createEvent: (data: Omit<EventItem, 'id'>) =>
    request<EventItem>('/events', { method: 'POST', body: JSON.stringify(data) }),
  updateEvent: (id: string, data: Omit<EventItem, 'id'>) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: JSON.stringify({ ...data, id }) }),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  getRegistrations: () => request<Registration[]>('/registrations'),
  getEventRegistrations: (eventId: string) =>
    request<Registration[]>(`/registrations?eventId=${encodeURIComponent(eventId)}`),
  register: (eventId: string, userId: string, comment: string) =>
    request<Registration>('/registrations', {
      method: 'POST',
      body: JSON.stringify({ eventId, userId, comment, createdAt: new Date().toISOString() }),
    }),
  unregister: (registrationId: string) =>
    request<void>(`/registrations/${registrationId}`, { method: 'DELETE' }),
};

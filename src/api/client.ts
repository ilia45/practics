import { EventItem, Registration, Role, User } from '../types';

const API_URL = 'http://localhost:3001';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`Ошибка API: ${res.status} ${res.statusText}`);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

export const api = {
  async login(username: string, password: string): Promise<User> {
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername || !password) {
      throw new Error('Введите логин и пароль');
    }
    const users = await request<User[]>('/users');
    const found = users.find(
      (u) => u.username.trim().toLowerCase() === normalizedUsername && u.password === password
    );
    if (!found) throw new Error('Неверный логин или пароль');
    const { password: _, ...safeUser } = found;
    return safeUser;
  },

  getUsers: () => request<User[]>('/users'),

  async createUser(data: Omit<User, 'id'>): Promise<User> {
    const username = data.username.trim().toLowerCase();
    const fullName = data.fullName.trim();
    if (!username || !fullName || !data.password) {
      throw new Error('Заполните логин, ФИО и пароль');
    }
    const users = await this.getUsers();
    if (users.some((u) => u.username.trim().toLowerCase() === username)) {
      throw new Error(`Пользователь с логином «${username}» уже существует`);
    }
    return request<User>('/users', {
      method: 'POST',
      body: JSON.stringify({ ...data, username, fullName }),
    });
  },

  updateUserRole: (id: string, role: Role) =>
    request<User>(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  async deleteUser(id: string): Promise<void> {
    const regs = await this.getRegistrations();
    const userRegs = regs.filter((r) => r.userId === id);
    await Promise.all(userRegs.map((r) => this.unregister(r.id)));
    return request<void>(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  getEvents: () => request<EventItem[]>('/events'),
  getEvent: (id: string) => request<EventItem>(`/events/${encodeURIComponent(id)}`),

  createEvent: (data: Omit<EventItem, 'id'>) =>
    request<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        title: data.title.trim(),
        location: data.location.trim(),
        description: data.description.trim(),
        maxGuests: data.maxGuests === null ? null : Math.max(1, Number(data.maxGuests)),
      }),
    }),

  updateEvent: (id: string, data: Omit<EventItem, 'id'>) =>
    request<EventItem>(`/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...data,
        id,
        title: data.title.trim(),
        location: data.location.trim(),
        description: data.description.trim(),
        maxGuests: data.maxGuests === null ? null : Math.max(1, Number(data.maxGuests)),
      }),
    }),

  async deleteEvent(id: string): Promise<void> {
    const regs = await this.getEventRegistrations(id);
    await Promise.all(regs.map((r) => this.unregister(r.id)));
    return request<void>(`/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  getRegistrations: () => request<Registration[]>('/registrations'),
  getEventRegistrations: (eventId: string) =>
    request<Registration[]>(`/registrations?eventId=${encodeURIComponent(eventId)}`),

  async register(eventId: string, userId: string, comment: string): Promise<Registration> {
    const [event, eventRegs] = await Promise.all([
      this.getEvent(eventId),
      this.getEventRegistrations(eventId),
    ]);

    if (!event) {
      throw new Error('Мероприятие не найдено.');
    }

    if (new Date(event.eventDate).getTime() < Date.now()) {
      throw new Error('Нельзя записаться на уже прошедшее мероприятие.');
    }

    if (eventRegs.some((r) => r.userId === userId)) {
      throw new Error('Вы уже записаны на это мероприятие.');
    }

    if (event.maxGuests !== null && eventRegs.length >= event.maxGuests) {
      throw new Error('Свободных мест больше нет.');
    }

    return request<Registration>('/registrations', {
      method: 'POST',
      body: JSON.stringify({
        eventId,
        userId,
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      }),
    });
  },

  unregister: (registrationId: string) =>
    request<void>(`/registrations/${encodeURIComponent(registrationId)}`, {
      method: 'DELETE',
    }),
};

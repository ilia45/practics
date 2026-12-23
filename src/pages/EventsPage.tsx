import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import { api } from '../api/client';
import { EventItem, Registration } from '../types';
import { useAuth } from '../context/AuthContext';

export const EventsPage = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getEvents(), api.getRegistrations()])
      .then(([ev, rg]) => {
        setEvents(ev);
        setRegs(rg);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter((e) =>
    `${e.title} ${e.description} ${e.location}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <p className="text-slate-500">Загрузка мероприятий...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Мероприятия отдела</h1>
        <input
          type="text"
          placeholder="Поиск по названию или месту..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs rounded-lg border bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((event) => {
          const eventRegs = regs.filter((r) => r.eventId === event.id);
          const isMe = eventRegs.some((r) => r.userId === user?.id);

          return (
            <Link
              key={event.id}
              to={`/events/${event.id}`}
              className="group overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="h-48 w-full overflow-hidden bg-slate-200">
                <img
                  src={event.imageUrl}
                  alt={event.title}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-semibold">{event.title}</h2>
                  {isMe && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      Вы записаны
                    </span>
                  )}
                </div>
                <p className="line-clamp-2 text-sm text-slate-600">{event.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(event.eventDate).toLocaleString('ru-RU')}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {event.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {eventRegs.length}{event.maxGuests ? ` / ${event.maxGuests}` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {event.properties.map((p, idx) => (
                    <span key={idx} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                      {p.key}: <b>{p.value}</b>
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

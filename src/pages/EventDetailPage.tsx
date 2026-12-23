import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Users } from 'lucide-react';
import { api } from '../api/client';
import { EventItem, Registration } from '../types';
import { useAuth } from '../context/AuthContext';

export const EventDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!id) return;
    const [ev, rg] = await Promise.all([api.getEvent(id), api.getEventRegistrations(id)]);
    setEvent(ev);
    setRegs(rg);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [id]);

  if (loading || !event) return <p className="text-slate-500">Загрузка...</p>;

  const myReg = regs.find((r) => r.userId === user?.id);
  const isFull = event.maxGuests !== null && regs.length >= event.maxGuests;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await api.register(event.id, user.id, comment.trim());
    setComment('');
    await loadData();
  };

  const handleUnregister = async () => {
    if (!myReg) return;
    await api.unregister(myReg.id);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <Link to="/events" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Назад к списку
      </Link>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <img src={event.imageUrl} alt={event.title} className="h-72 w-full object-cover" />
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold">{event.title}</h1>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-indigo-500" />
                {new Date(event.eventDate).toLocaleString('ru-RU')}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-indigo-500" />
                {event.location}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-indigo-500" />
                Записалось: {regs.length}{event.maxGuests ? ` из ${event.maxGuests}` : ''}
              </span>
            </div>
          </div>

          <p className="text-slate-700 leading-relaxed">{event.description}</p>

          <div>
            <h2 className="font-semibold mb-2">Характеристики мероприятия</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {event.properties.map((prop, i) => (
                <div key={i} className="rounded-lg border bg-slate-50 px-3 py-2 text-sm">
                  <span className="text-slate-500">{prop.key}:</span>{' '}
                  <span className="font-medium">{prop.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t pt-5">
            {myReg ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl bg-emerald-50 p-4 border border-emerald-200">
                <div>
                  <p className="font-medium text-emerald-800">Вы записаны на это мероприятие</p>
                  {myReg.comment && (
                    <p className="text-sm text-emerald-700 mt-0.5">Ваш комментарий: {myReg.comment}</p>
                  )}
                </div>
                <button
                  onClick={handleUnregister}
                  className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Отменить запись
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3 max-w-lg">
                <label className="block text-sm font-medium">
                  Комментарий к записи (необязательно)
                </label>
                <input
                  type="text"
                  placeholder="Например: приду с ребёнком, буду к 18:00"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isFull}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-slate-400"
                >
                  {isFull ? 'Свободных мест нет' : 'Записаться на мероприятие'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

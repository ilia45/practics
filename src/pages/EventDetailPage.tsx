import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Users, CheckCircle2, XCircle } from 'lucide-react';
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [ev, evRegs] = await Promise.all([
        api.getEvent(id),
        api.getEventRegistrations(id),
      ]);
      setEvent(ev);
      setRegs(evRegs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить мероприятие');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  if (loading) {
    return <div className="py-12 text-center text-slate-500">Загрузка...</div>;
  }

  if (!event) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-red-600">{error || 'Мероприятие не найдено'}</p>
        <Link to="/" className="inline-flex items-center gap-1 text-indigo-600 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Вернуться к списку
        </Link>
      </div>
    );
  }

  const myRegistration = user ? regs.find((r) => r.userId === user.id) : undefined;
  const isPast = new Date(event.eventDate).getTime() < Date.now();
  const isFull = event.maxGuests !== null && regs.length >= event.maxGuests;
  const spotsLeft = event.maxGuests !== null ? Math.max(0, event.maxGuests - regs.length) : null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await api.register(event.id, user.id, comment);
      setComment('');
      setMessage('Вы успешно записаны на мероприятие!');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось записаться');
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnregister = async () => {
    if (!myRegistration || submitting) return;
    if (!confirm('Отменить вашу запись на это мероприятие?')) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await api.unregister(myRegistration.id);
      setMessage('Запись успешно отменена.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отменить запись');
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Все мероприятия
      </Link>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        {event.imageUrl && (
          <img
            src={event.imageUrl}
            alt={event.title}
            className="h-64 w-full object-cover"
          />
        )}
        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-indigo-500" />
                  {new Date(event.eventDate).toLocaleString('ru-RU')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-indigo-500" />
                  {event.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-indigo-500" />
                  {event.maxGuests !== null
                    ? `${regs.length} / ${event.maxGuests} (осталось мест: ${spotsLeft})`
                    : `Записалось: ${regs.length} (без лимита)`}
                </span>
              </div>
            </div>

            {isPast && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Мероприятие прошло
              </span>
            )}
            {!isPast && isFull && !myRegistration && (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-600">
                Мест нет
              </span>
            )}
          </div>

          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{event.description}</p>

          {event.properties.length > 0 && (
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              {event.properties.map((p, idx) => (
                <div key={idx} className="text-sm">
                  <span className="text-slate-500">{p.key}:</span>{' '}
                  <span className="font-medium text-slate-900">{p.value}</span>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
              {message}
            </div>
          )}

          <div className="border-t pt-5">
            {!user ? (
              <p className="text-sm text-slate-600">
                Чтобы записаться на мероприятие,{' '}
                <Link to="/login" className="font-medium text-indigo-600 hover:underline">
                  войдите в аккаунт
                </Link>
                .
              </p>
            ) : myRegistration ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 font-medium text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                    Вы записаны на это мероприятие
                  </div>
                  {myRegistration.comment && (
                    <p className="text-xs text-emerald-700">
                      Ваш комментарий: {myRegistration.comment}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={submitting || isPast}
                  onClick={handleUnregister}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  {submitting ? 'Отмена...' : 'Отменить запись'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3">
                <textarea
                  rows={2}
                  disabled={isPast || isFull || submitting}
                  placeholder="Комментарий к записи (необязательно)"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  disabled={isPast || isFull || submitting}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPast
                    ? 'Мероприятие уже прошло'
                    : isFull
                    ? 'Свободных мест нет'
                    : submitting
                    ? 'Запись...'
                    : 'Записаться'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

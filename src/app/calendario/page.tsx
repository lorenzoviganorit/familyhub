'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import PageContainer from '@/components/layout/PageContainer';
import FloatingActionButton from '@/components/ui/FloatingActionButton';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import type { CalendarEvent } from '@/lib/types';

const COLORS = [
  '#6366F1', '#EF4444', '#F59E0B', '#10B981', '#3B82F6',
  '#EC4899', '#8B5CF6', '#F97316', '#14B8A6', '#64748B',
];

const DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];

export default function CalendarioPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [loading, setLoading] = useState(true);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const loadEvents = useCallback(async () => {
    const supabase = createClient();
    const firstDay = new Date(year, month, 1).toISOString().split('T')[0];
    const lastDay = new Date(year, month + 1, 0).toISOString().split('T')[0];

    const { data } = await supabase
      .from('calendar_events')
      .select('*')
      .gte('start_date', firstDay)
      .lte('start_date', lastDay)
      .order('start_date')
      .order('start_time');

    setEvents(data || []);
    setLoading(false);
  }, [year, month]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // Build calendar grid
  const firstDayOfMonth = new Date(year, month, 1);
  // Monday = 0, Sunday = 6
  let startDay = firstDayOfMonth.getDay() - 1;
  if (startDay < 0) startDay = 6;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < startDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const eventsForDate = (date: string) =>
    events.filter((e) => e.start_date === date);

  const selectedEvents = selectedDate ? eventsForDate(selectedDate) : [];

  function navigateMonth(delta: number) {
    setCurrentDate(new Date(year, month + delta, 1));
    setSelectedDate(null);
  }

  function handleDayClick(day: number) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(dateStr === selectedDate ? null : dateStr);
  }

  function openNewEvent() {
    setEditingEvent(null);
    setShowForm(true);
  }

  function openEditEvent(event: CalendarEvent) {
    setEditingEvent(event);
    setShowForm(true);
  }

  async function handleDeleteEvent(id: string) {
    const supabase = createClient();
    await supabase.from('calendar_events').delete().eq('id', id);
    await loadEvents();
  }

  return (
    <PageContainer>
      <div className="py-4 space-y-4">
        {/* Month navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigateMonth(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white active:bg-gray-100 text-gray-600 text-lg"
          >
            ◀
          </button>
          <h2 className="text-lg font-bold text-gray-800">
            {MONTHS[month]} {year}
          </h2>
          <button
            onClick={() => navigateMonth(1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white active:bg-gray-100 text-gray-600 text-lg"
          >
            ▶
          </button>
        </div>

        {/* Calendar grid */}
        <Card className="p-3">
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map((day) => (
              <div key={day} className="text-center text-xs font-semibold text-gray-400 py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, idx) => {
              if (day === null) return <div key={`empty-${idx}`} />;

              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEvents = eventsForDate(dateStr);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;

              return (
                <button
                  key={dateStr}
                  onClick={() => handleDayClick(day)}
                  className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-medium transition-all ${
                    isSelected
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : isToday
                      ? 'bg-indigo-100 text-indigo-600'
                      : 'text-gray-700 hover:bg-gray-50 active:bg-gray-100'
                  }`}
                >
                  {day}
                  {dayEvents.length > 0 && (
                    <div className="flex gap-0.5 mt-0.5">
                      {dayEvents.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className="w-1 h-1 rounded-full"
                          style={{
                            backgroundColor: isSelected ? '#fff' : e.color,
                          }}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected date events */}
        {selectedDate && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-500 px-1">
              {new Date(selectedDate + 'T00:00:00').toLocaleDateString('it-IT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h3>

            {selectedEvents.length > 0 ? (
              selectedEvents.map((event) => (
                <Card
                  key={event.id}
                  className="flex items-start gap-3 cursor-pointer"
                  onClick={() => openEditEvent(event)}
                >
                  <div
                    className="w-1 self-stretch rounded-full flex-shrink-0"
                    style={{ backgroundColor: event.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 truncate">
                      {event.title}
                    </p>
                    {event.start_time && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        🕐 {event.start_time.slice(0, 5)}
                        {event.end_time ? ` - ${event.end_time.slice(0, 5)}` : ''}
                      </p>
                    )}
                    {event.description && (
                      <p className="text-xs text-gray-400 mt-1 truncate">
                        {event.description}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteEvent(event.id);
                    }}
                    className="text-gray-300 hover:text-red-400 text-sm p-1"
                  >
                    🗑️
                  </button>
                </Card>
              ))
            ) : (
              <Card className="text-center py-6">
                <p className="text-gray-400 text-sm">Nessun evento</p>
              </Card>
            )}
          </div>
        )}

        {!selectedDate && !loading && events.length === 0 && (
          <EmptyState
            icon="📅"
            title="Nessun evento questo mese"
            description="Tocca + per aggiungere un evento"
          />
        )}
      </div>

      <FloatingActionButton onClick={openNewEvent} />

      {/* Event Form Modal */}
      <EventFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingEvent(null);
        }}
        event={editingEvent}
        defaultDate={selectedDate}
        onSaved={loadEvents}
      />
    </PageContainer>
  );
}

// ── Event Form Modal ──────────────────────────────────

interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: CalendarEvent | null;
  defaultDate: string | null;
  onSaved: () => void;
}

function EventFormModal({ isOpen, onClose, event, defaultDate, onSaved }: EventFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [allDay, setAllDay] = useState(true);
  const [color, setColor] = useState(COLORS[0]);
  const [recurring, setRecurring] = useState<string>('none');
  const [reminderMinutes, setReminderMinutes] = useState(60);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setDescription(event.description || '');
      setStartDate(event.start_date);
      setStartTime(event.start_time?.slice(0, 5) || '');
      setEndTime(event.end_time?.slice(0, 5) || '');
      setAllDay(event.all_day);
      setColor(event.color);
      setRecurring(event.recurring);
      setReminderMinutes(event.reminder_minutes);
    } else {
      setTitle('');
      setDescription('');
      setStartDate(defaultDate || new Date().toISOString().split('T')[0]);
      setStartTime('');
      setEndTime('');
      setAllDay(true);
      setColor(COLORS[0]);
      setRecurring('none');
      setReminderMinutes(60);
    }
  }, [event, defaultDate, isOpen]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const eventData = {
      title,
      description: description || null,
      start_date: startDate,
      start_time: allDay ? null : startTime || null,
      end_time: allDay ? null : endTime || null,
      all_day: allDay,
      color,
      recurring,
      reminder_minutes: reminderMinutes,
      created_by: user?.id,
    };

    if (event) {
      await supabase.from('calendar_events').update(eventData).eq('id', event.id);
    } else {
      await supabase.from('calendar_events').insert(eventData);
    }

    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={event ? 'Modifica Evento' : 'Nuovo Evento'}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Titolo</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Es: Dentista, Compleanno mamma..."
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="allDay"
            checked={allDay}
            onChange={(e) => setAllDay(e.target.checked)}
            className="rounded"
          />
          <label htmlFor="allDay" className="text-sm text-gray-700">Tutto il giorno</label>
        </div>

        {!allDay && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ora inizio</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ora fine</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Dettagli opzionali..."
            rows={2}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Colore</label>
          <div className="flex gap-2 flex-wrap">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full transition-all ${
                  color === c ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Ripetizione</label>
          <select
            value={recurring}
            onChange={(e) => setRecurring(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          >
            <option value="none">Mai</option>
            <option value="daily">Ogni giorno</option>
            <option value="weekly">Ogni settimana</option>
            <option value="monthly">Ogni mese</option>
            <option value="yearly">Ogni anno</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            🔔 Promemoria Telegram
          </label>
          <select
            value={reminderMinutes}
            onChange={(e) => setReminderMinutes(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          >
            <option value={0}>Nessuno</option>
            <option value={15}>15 minuti prima</option>
            <option value={30}>30 minuti prima</option>
            <option value={60}>1 ora prima</option>
            <option value={120}>2 ore prima</option>
            <option value={1440}>1 giorno prima</option>
            <option value={2880}>2 giorni prima</option>
          </select>
        </div>

        <Button type="submit" disabled={saving} className="w-full" size="lg">
          {saving ? 'Salvataggio...' : event ? 'Salva Modifiche' : 'Crea Evento'}
        </Button>
      </form>
    </Modal>
  );
}

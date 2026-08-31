'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import PageContainer from '@/components/layout/PageContainer';
import Card from '@/components/ui/Card';
import Link from 'next/link';
import type { CalendarEvent, ShoppingItem, Todo } from '@/lib/types';

interface DashboardData {
  todayEvents: CalendarEvent[];
  uncheckedItems: number;
  pendingTodos: Todo[];
  userName: string;
}

export default function HomePage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const today = new Date().toISOString().split('T')[0];

      const [profileRes, eventsRes, shoppingRes, todosRes] = await Promise.all([
        supabase.from('profiles').select('display_name').eq('id', user.id).single(),
        supabase.from('calendar_events').select('*').eq('start_date', today).order('start_time'),
        supabase.from('shopping_items').select('id').eq('checked', false),
        supabase.from('todos').select('*, category:todo_categories(*)').eq('completed', false).order('deadline', { ascending: true, nullsFirst: false }).limit(5),
      ]);

      setData({
        userName: profileRes.data?.display_name || 'Ciao',
        todayEvents: eventsRes.data || [],
        uncheckedItems: shoppingRes.data?.length || 0,
        pendingTodos: todosRes.data || [],
      });
      setLoading(false);
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
        </div>
      </PageContainer>
    );
  }

  const greeting = getGreeting();

  return (
    <PageContainer>
      <div className="space-y-4 py-4">
        {/* Greeting */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {greeting}, {data?.userName}! 👋
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleDateString('it-IT', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>

        {/* Today's events */}
        <Link href="/calendario">
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">📅</span>
              <h3 className="font-semibold text-gray-700">Oggi</h3>
            </div>
            {data?.todayEvents.length ? (
              <ul className="space-y-2">
                {data.todayEvents.map((event) => (
                  <li key={event.id} className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: event.color }}
                    />
                    <span className="text-sm text-gray-600">
                      {event.start_time
                        ? `${event.start_time.slice(0, 5)} - `
                        : ''}
                      {event.title}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-400">Nessun evento oggi</p>
            )}
          </Card>
        </Link>

        {/* Shopping */}
        <Link href="/spesa">
          <Card className="hover:shadow-md transition-shadow mt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🛒</span>
                <h3 className="font-semibold text-gray-700">Lista della Spesa</h3>
              </div>
              {data?.uncheckedItems ? (
                <span className="bg-amber-100 text-amber-700 text-sm font-bold px-3 py-1 rounded-full">
                  {data.uncheckedItems}
                </span>
              ) : (
                <span className="text-sm text-gray-400">Tutto preso! ✨</span>
              )}
            </div>
          </Card>
        </Link>

        {/* Pending todos */}
        <Link href="/cose-da-fare">
          <Card className="hover:shadow-md transition-shadow mt-3">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">✅</span>
              <h3 className="font-semibold text-gray-700">Da Fare</h3>
            </div>
            {data?.pendingTodos.length ? (
              <ul className="space-y-2">
                {data.pendingTodos.slice(0, 3).map((todo) => (
                  <li key={todo.id} className="flex items-center gap-2">
                    <span className="text-sm">
                      {todo.category?.icon || '📌'}
                    </span>
                    <span className="text-sm text-gray-600 flex-1 truncate">
                      {todo.title}
                    </span>
                    {todo.deadline && (
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        new Date(todo.deadline) < new Date()
                          ? 'bg-red-100 text-red-600'
                          : 'bg-gray-100 text-gray-500'
                      }`}>
                        {new Date(todo.deadline).toLocaleDateString('it-IT', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    )}
                  </li>
                ))}
                {data.pendingTodos.length > 3 && (
                  <li className="text-xs text-gray-400">
                    + altri {data.pendingTodos.length - 3}
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-sm text-gray-400">Tutto fatto! 🎉</p>
            )}
          </Card>
        </Link>

        {/* Quick links */}
        <div className="grid grid-cols-3 gap-3 mt-3">
          <Link href="/ristoranti">
            <Card className="hover:shadow-md transition-shadow text-center py-4">
              <span className="text-3xl">🍽️</span>
              <p className="text-xs text-gray-500 mt-1">Ristoranti</p>
            </Card>
          </Link>
          <Link href="/viaggi">
            <Card className="hover:shadow-md transition-shadow text-center py-4">
              <span className="text-3xl">✈️</span>
              <p className="text-xs text-gray-500 mt-1">Viaggi</p>
            </Card>
          </Link>
          <Link href="/ricette">
            <Card className="hover:shadow-md transition-shadow text-center py-4">
              <span className="text-3xl">👨‍🍳</span>
              <p className="text-xs text-gray-500 mt-1">Ricette</p>
            </Card>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buongiorno';
  if (hour < 18) return 'Buon pomeriggio';
  return 'Buonasera';
}

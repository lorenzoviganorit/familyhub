'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import PageContainer from '@/components/layout/PageContainer';
import FloatingActionButton from '@/components/ui/FloatingActionButton';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import type { Todo, TodoCategory } from '@/lib/types';

export default function CoseDaFarePage() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [categories, setCategories] = useState<TodoCategory[]>([]);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const [todosRes, catsRes] = await Promise.all([
      supabase.from('todos').select('*, category:todo_categories(*)').order('created_at', { ascending: false }),
      supabase.from('todo_categories').select('*').order('sort_order'),
    ]);
    setTodos(todosRes.data || []);
    setCategories(catsRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pending = todos.filter((t) => !t.completed);
  const completed = todos.filter((t) => t.completed);

  const filtered = filterCategory
    ? pending.filter((t) => t.category_id === filterCategory)
    : pending;

  // Sort: overdue first, then by deadline, then by creation date
  const sorted = [...filtered].sort((a, b) => {
    if (a.deadline && b.deadline) {
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    }
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  async function toggleTodo(todo: Todo) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const newCompleted = !todo.completed;

    await supabase.from('todos').update({
      completed: newCompleted,
      completed_at: newCompleted ? new Date().toISOString() : null,
      completed_by: newCompleted ? user?.id : null,
    }).eq('id', todo.id);

    loadData();
  }

  async function deleteTodo(id: string) {
    const supabase = createClient();
    await supabase.from('todos').delete().eq('id', id);
    loadData();
  }

  function isOverdue(deadline: string) {
    return new Date(deadline) < new Date();
  }

  return (
    <PageContainer>
      <div className="py-4 space-y-4">
        {/* Category filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          <button
            onClick={() => setFilterCategory(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              !filterCategory
                ? 'bg-indigo-500 text-white'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            Tutte
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilterCategory(filterCategory === cat.id ? null : cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                filterCategory === cat.id
                  ? 'text-white'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
              style={
                filterCategory === cat.id
                  ? { backgroundColor: cat.color }
                  : undefined
              }
            >
              {cat.icon} {cat.name}
            </button>
          ))}
        </div>

        {/* Toggle archive */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {sorted.length > 0 ? `${sorted.length} da fare` : 'Tutto fatto! 🎉'}
          </p>
          <button
            onClick={() => setShowArchive(!showArchive)}
            className="text-xs text-indigo-500 font-medium"
          >
            {showArchive ? 'Nascondi archivio' : `Archivio (${completed.length})`}
          </button>
        </div>

        {/* Pending todos */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
          </div>
        ) : sorted.length === 0 && !showArchive ? (
          <EmptyState
            icon="✅"
            title="Niente da fare"
            description="Tocca + per aggiungere un'incombenza"
          />
        ) : (
          <div className="space-y-2">
            {sorted.map((todo) => (
              <Card key={todo.id} className="flex items-start gap-3 p-3">
                <button
                  onClick={() => toggleTodo(todo)}
                  className="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center flex-shrink-0 mt-0.5 hover:border-green-400 transition-colors"
                >
                  {/* empty circle */}
                </button>
                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => {
                    setEditingTodo(todo);
                    setShowForm(true);
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800 truncate">
                      {todo.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {todo.category && (
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: todo.category.color + '20',
                          color: todo.category.color,
                        }}
                      >
                        {todo.category.icon} {todo.category.name}
                      </span>
                    )}
                    {todo.deadline && (
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                          isOverdue(todo.deadline)
                            ? 'bg-red-100 text-red-600'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        📅 {new Date(todo.deadline).toLocaleDateString('it-IT', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    )}
                  </div>
                  {todo.description && (
                    <p className="text-xs text-gray-400 mt-1 truncate">
                      {todo.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="text-gray-300 hover:text-red-400 text-xs p-1"
                >
                  🗑️
                </button>
              </Card>
            ))}
          </div>
        )}

        {/* Archive */}
        {showArchive && completed.length > 0 && (
          <div className="space-y-2 mt-6">
            <h3 className="text-sm font-semibold text-gray-400 px-1">
              📦 Archivio ({completed.length})
            </h3>
            {completed.map((todo) => (
              <Card key={todo.id} className="flex items-center gap-3 p-3 opacity-50">
                <button
                  onClick={() => toggleTodo(todo)}
                  className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 text-white text-xs"
                >
                  ✓
                </button>
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-gray-400 line-through truncate block">
                    {todo.title}
                  </span>
                  {todo.completed_at && (
                    <span className="text-[10px] text-gray-300">
                      Fatto il {new Date(todo.completed_at).toLocaleDateString('it-IT')}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <FloatingActionButton onClick={() => { setEditingTodo(null); setShowForm(true); }} />

      {/* Todo Form Modal */}
      <TodoFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingTodo(null);
        }}
        todo={editingTodo}
        categories={categories}
        onSaved={loadData}
      />
    </PageContainer>
  );
}

// ── Todo Form Modal ──────────────────────────────────

interface TodoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  todo: Todo | null;
  categories: TodoCategory[];
  onSaved: () => void;
}

function TodoFormModal({ isOpen, onClose, todo, categories, onSaved }: TodoFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (todo) {
      setTitle(todo.title);
      setDescription(todo.description || '');
      setCategoryId(todo.category_id || '');
      setDeadline(todo.deadline ? todo.deadline.split('T')[0] : '');
    } else {
      setTitle('');
      setDescription('');
      setCategoryId('');
      setDeadline('');
    }
  }, [todo, isOpen]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const todoData = {
      title,
      description: description || null,
      category_id: categoryId || null,
      deadline: deadline ? new Date(deadline + 'T23:59:59').toISOString() : null,
      created_by: user?.id,
    };

    if (todo) {
      await supabase.from('todos').update(todoData).eq('id', todo.id);
    } else {
      await supabase.from('todos').insert(todoData);
    }

    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={todo ? 'Modifica' : 'Nuova Cosa da Fare'}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Cosa?</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Es: Rinnovare assicurazione..."
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryId('')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                !categoryId ? 'bg-gray-700 text-white' : 'bg-gray-100 text-gray-500'
              }`}
            >
              Nessuna
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  categoryId === cat.id ? 'text-white' : 'bg-gray-100 text-gray-600'
                }`}
                style={
                  categoryId === cat.id ? { backgroundColor: cat.color } : undefined
                }
              >
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            📅 Scadenza (opzionale)
          </label>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <p className="text-xs text-gray-400 mt-1">
            Se impostata, riceverai una notifica Telegram
          </p>
        </div>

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

        <Button type="submit" disabled={saving || !title.trim()} className="w-full" size="lg">
          {saving ? 'Salvataggio...' : todo ? 'Salva Modifiche' : 'Aggiungi'}
        </Button>
      </form>
    </Modal>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import PageContainer from '@/components/layout/PageContainer';
import FloatingActionButton from '@/components/ui/FloatingActionButton';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import type { Restaurant } from '@/lib/types';

export default function RistorantiPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Restaurant | null>(null);
  const [filter, setFilter] = useState<'all' | 'to-visit' | 'visited'>('all');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('restaurants')
      .select('*')
      .order('created_at', { ascending: false });
    setRestaurants(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = restaurants.filter((r) => {
    if (filter === 'to-visit') return !r.visited;
    if (filter === 'visited') return r.visited;
    return true;
  });

  async function toggleVisited(restaurant: Restaurant) {
    const supabase = createClient();
    await supabase
      .from('restaurants')
      .update({ visited: !restaurant.visited })
      .eq('id', restaurant.id);
    loadData();
  }

  async function deleteRestaurant(id: string) {
    const supabase = createClient();
    await supabase.from('restaurants').delete().eq('id', id);
    loadData();
  }

  return (
    <PageContainer>
      <div className="py-4 space-y-4">
        {/* Filter */}
        <div className="flex items-center gap-2">
          {(['all', 'to-visit', 'visited'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filter === f
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              {f === 'all' ? 'Tutti' : f === 'to-visit' ? '🎯 Da provare' : '✅ Provati'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="🍽️"
            title="Nessun ristorante"
            description="Tocca + per aggiungere un posto dove mangiare"
          />
        ) : (
          <div className="space-y-2">
            {filtered.map((r) => (
              <Card key={r.id} className="p-3">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleVisited(r)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs transition-colors ${
                      r.visited
                        ? 'bg-green-500 text-white'
                        : 'border-2 border-gray-300 hover:border-green-400'
                    }`}
                  >
                    {r.visited ? '✓' : ''}
                  </button>
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => { setEditing(r); setShowForm(true); }}
                  >
                    <p className={`text-sm font-semibold ${r.visited ? 'text-gray-400' : 'text-gray-800'}`}>
                      {r.name}
                    </p>
                    {r.note && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate">{r.note}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {r.maps_url && (
                      <a
                        href={r.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 text-lg p-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        📍
                      </a>
                    )}
                    <button
                      onClick={() => deleteRestaurant(r.id)}
                      className="text-gray-300 hover:text-red-400 text-xs p-1"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <FloatingActionButton onClick={() => { setEditing(null); setShowForm(true); }} />

      <RestaurantFormModal
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditing(null); }}
        restaurant={editing}
        onSaved={loadData}
      />
    </PageContainer>
  );
}

// ── Restaurant Form Modal ──────────────────────────────────

function RestaurantFormModal({
  isOpen,
  onClose,
  restaurant,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  restaurant: Restaurant | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (restaurant) {
      setName(restaurant.name);
      setMapsUrl(restaurant.maps_url || '');
      setNote(restaurant.note || '');
    } else {
      setName('');
      setMapsUrl('');
      setNote('');
    }
  }, [restaurant, isOpen]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const data = {
      name,
      maps_url: mapsUrl || null,
      note: note || null,
      created_by: user?.id,
    };

    if (restaurant) {
      await supabase.from('restaurants').update(data).eq('id', restaurant.id);
    } else {
      await supabase.from('restaurants').insert(data);
    }

    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={restaurant ? 'Modifica' : 'Nuovo Ristorante'}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Es: Trattoria da Mario"
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">📍 Link Google Maps</label>
          <input
            type="url"
            value={mapsUrl}
            onChange={(e) => setMapsUrl(e.target.value)}
            placeholder="https://maps.google.com/..."
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es: Ottima carbonara, prenotare il weekend..."
            rows={3}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm resize-none"
          />
        </div>
        <Button type="submit" disabled={saving || !name.trim()} className="w-full" size="lg">
          {saving ? 'Salvataggio...' : restaurant ? 'Salva' : 'Aggiungi'}
        </Button>
      </form>
    </Modal>
  );
}

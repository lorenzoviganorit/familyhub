'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import PageContainer from '@/components/layout/PageContainer';
import FloatingActionButton from '@/components/ui/FloatingActionButton';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import type { Recipe } from '@/lib/types';

const SOURCE_ICONS: Record<string, string> = {
  instagram: '📸',
  giallozafferano: '🟡',
  other: '🔗',
};

const SOURCE_LABELS: Record<string, string> = {
  instagram: 'Instagram',
  giallozafferano: 'Giallo Zafferano',
  other: 'Altro',
};

function detectSource(url: string): 'instagram' | 'giallozafferano' | 'other' {
  if (url.includes('instagram.com')) return 'instagram';
  if (url.includes('giallozafferano.it')) return 'giallozafferano';
  return 'other';
}

export default function RicettePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const [filterSource, setFilterSource] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('recipes')
      .select('*')
      .order('created_at', { ascending: false });
    setRecipes(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = filterSource
    ? recipes.filter((r) => r.source_type === filterSource)
    : recipes;

  async function deleteRecipe(id: string) {
    const supabase = createClient();
    await supabase.from('recipes').delete().eq('id', id);
    loadData();
  }

  return (
    <PageContainer>
      <div className="py-4 space-y-4">
        {/* Source filter */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterSource(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              !filterSource
                ? 'bg-indigo-500 text-white'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            Tutte
          </button>
          {Object.entries(SOURCE_LABELS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilterSource(filterSource === key ? null : key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                filterSource === key
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              {SOURCE_ICONS[key]} {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="👨‍🍳"
            title="Nessuna ricetta"
            description="Tocca + per salvare una ricetta da provare"
          />
        ) : (
          <div className="space-y-2">
            {filtered.map((recipe) => (
              <Card key={recipe.id} className="p-3">
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-0.5">
                    {SOURCE_ICONS[recipe.source_type]}
                  </span>
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => { setEditing(recipe); setShowForm(true); }}
                  >
                    <p className="text-sm font-semibold text-gray-800">
                      {recipe.name}
                    </p>
                    {recipe.note && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate">{recipe.note}</p>
                    )}
                    <span className="text-[10px] text-gray-300 mt-1 block">
                      {SOURCE_LABELS[recipe.source_type]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {recipe.url && (
                      <a
                        href={recipe.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 text-sm p-1 hover:bg-blue-50 rounded-lg"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Apri ↗
                      </a>
                    )}
                    <button
                      onClick={() => deleteRecipe(recipe.id)}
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

      <RecipeFormModal
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditing(null); }}
        recipe={editing}
        onSaved={loadData}
      />
    </PageContainer>
  );
}

function RecipeFormModal({
  isOpen,
  onClose,
  recipe,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  recipe: Recipe | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [sourceType, setSourceType] = useState<string>('other');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (recipe) {
      setName(recipe.name);
      setUrl(recipe.url || '');
      setSourceType(recipe.source_type);
      setNote(recipe.note || '');
    } else {
      setName('');
      setUrl('');
      setSourceType('other');
      setNote('');
    }
  }, [recipe, isOpen]);

  function handleUrlChange(value: string) {
    setUrl(value);
    if (value) {
      setSourceType(detectSource(value));
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const data = {
      name,
      url: url || null,
      source_type: sourceType,
      note: note || null,
      created_by: user?.id,
    };

    if (recipe) {
      await supabase.from('recipes').update(data).eq('id', recipe.id);
    } else {
      await supabase.from('recipes').insert(data);
    }

    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={recipe ? 'Modifica' : 'Nuova Ricetta'}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome piatto</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Es: Risotto ai funghi, Tiramisù..."
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">🔗 Link alla ricetta</label>
          <input
            type="url"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="https://www.instagram.com/p/... o giallozafferano.it/..."
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          {url && (
            <p className="text-xs text-gray-400 mt-1">
              Fonte rilevata: {SOURCE_ICONS[sourceType]} {SOURCE_LABELS[sourceType]}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es: Variante senza glutine, tempo di cottura..."
            rows={3}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm resize-none"
          />
        </div>
        <Button type="submit" disabled={saving || !name.trim()} className="w-full" size="lg">
          {saving ? 'Salvataggio...' : recipe ? 'Salva' : 'Aggiungi'}
        </Button>
      </form>
    </Modal>
  );
}

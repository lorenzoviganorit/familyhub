'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import PageContainer from '@/components/layout/PageContainer';
import FloatingActionButton from '@/components/ui/FloatingActionButton';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import type {
  ShoppingItem,
  ShoppingCategory,
  SupermarketConfig,
  SupermarketCategoryOrder,
} from '@/lib/types';

export default function SpesaPage() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [categories, setCategories] = useState<ShoppingCategory[]>([]);
  const [supermarkets, setSupermarkets] = useState<SupermarketConfig[]>([]);
  const [categoryOrders, setCategoryOrders] = useState<SupermarketCategoryOrder[]>([]);
  const [selectedSupermarket, setSelectedSupermarket] = useState<string | null>(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showManageCategories, setShowManageCategories] = useState(false);
  const [showManageSupermarkets, setShowManageSupermarkets] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const [itemsRes, catsRes, superRes, ordersRes] = await Promise.all([
      supabase.from('shopping_items').select('*, category:shopping_categories(*)').order('created_at', { ascending: false }),
      supabase.from('shopping_categories').select('*').order('default_sort_order'),
      supabase.from('supermarket_configs').select('*').order('name'),
      supabase.from('supermarket_category_orders').select('*'),
    ]);

    setItems(itemsRes.data || []);
    setCategories(catsRes.data || []);
    setSupermarkets(superRes.data || []);
    setCategoryOrders(ordersRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sort categories based on supermarket config
  function getSortedCategories(): ShoppingCategory[] {
    if (!selectedSupermarket) {
      return [...categories].sort((a, b) => a.default_sort_order - b.default_sort_order);
    }
    const orders = categoryOrders.filter((o) => o.supermarket_id === selectedSupermarket);
    return [...categories].sort((a, b) => {
      const orderA = orders.find((o) => o.category_id === a.id)?.sort_order ?? 999;
      const orderB = orders.find((o) => o.category_id === b.id)?.sort_order ?? 999;
      return orderA - orderB;
    });
  }

  // Group items by category
  function getGroupedItems() {
    const sortedCats = getSortedCategories();
    const unchecked = items.filter((i) => !i.checked);
    const checked = items.filter((i) => i.checked);

    const grouped: { category: ShoppingCategory | null; items: ShoppingItem[] }[] = [];

    for (const cat of sortedCats) {
      const catItems = unchecked.filter((i) => i.category_id === cat.id);
      if (catItems.length > 0) {
        grouped.push({ category: cat, items: catItems });
      }
    }

    // Items without category
    const noCatItems = unchecked.filter((i) => !i.category_id);
    if (noCatItems.length > 0) {
      grouped.push({ category: null, items: noCatItems });
    }

    return { grouped, checked };
  }

  async function toggleItem(item: ShoppingItem) {
    const supabase = createClient();
    const newChecked = !item.checked;
    await supabase
      .from('shopping_items')
      .update({
        checked: newChecked,
        checked_at: newChecked ? new Date().toISOString() : null,
      })
      .eq('id', item.id);
    loadData();
  }

  async function deleteItem(id: string) {
    const supabase = createClient();
    await supabase.from('shopping_items').delete().eq('id', id);
    loadData();
  }

  async function clearChecked() {
    const supabase = createClient();
    const checkedIds = items.filter((i) => i.checked).map((i) => i.id);
    if (checkedIds.length > 0) {
      await supabase.from('shopping_items').delete().in('id', checkedIds);
      loadData();
    }
  }

  const { grouped, checked } = getGroupedItems();
  const uncheckedCount = items.filter((i) => !i.checked).length;

  return (
    <PageContainer>
      <div className="py-4 space-y-4">
        {/* Supermarket selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          <button
            onClick={() => setSelectedSupermarket(null)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              !selectedSupermarket
                ? 'bg-indigo-500 text-white'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            Ordine standard
          </button>
          {supermarkets.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSupermarket(s.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                selectedSupermarket === s.id
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              🏪 {s.name}
            </button>
          ))}
          <button
            onClick={() => setShowManageSupermarkets(true)}
            className="px-2 py-1.5 rounded-full text-sm text-gray-400 hover:bg-gray-100 whitespace-nowrap"
          >
            ⚙️
          </button>
        </div>

        {/* Counter */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {uncheckedCount > 0
              ? `${uncheckedCount} da comprare`
              : 'Tutto preso! ✨'}
          </p>
          <button
            onClick={() => setShowManageCategories(true)}
            className="text-xs text-indigo-500 font-medium"
          >
            Gestisci categorie
          </button>
        </div>

        {/* Shopping list grouped by category */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
          </div>
        ) : grouped.length === 0 && checked.length === 0 ? (
          <EmptyState
            icon="🛒"
            title="Lista vuota"
            description="Tocca + per aggiungere qualcosa da comprare"
          />
        ) : (
          <div className="space-y-4">
            {grouped.map(({ category, items: catItems }) => (
              <div key={category?.id || 'no-cat'}>
                <div className="flex items-center gap-2 mb-2 px-1">
                  <span className="text-lg">{category?.icon || '📦'}</span>
                  <span
                    className="text-sm font-semibold"
                    style={{ color: category?.color || '#64748B' }}
                  >
                    {category?.name || 'Altro'}
                  </span>
                  <span className="text-xs text-gray-300">({catItems.length})</span>
                </div>
                <div className="space-y-1">
                  {catItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 bg-white rounded-xl px-3 py-2.5 shadow-sm border border-gray-50"
                    >
                      <button
                        onClick={() => toggleItem(item)}
                        className="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center flex-shrink-0 hover:border-indigo-400 transition-colors"
                      >
                        {/* empty circle */}
                      </button>
                      <span className="text-sm text-gray-700 flex-1">{item.name}</span>
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="text-gray-300 hover:text-red-400 text-xs p-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Checked items */}
            {checked.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-sm font-semibold text-gray-400">
                    ✓ Presi ({checked.length})
                  </span>
                  <button
                    onClick={clearChecked}
                    className="text-xs text-red-400 font-medium"
                  >
                    Elimina tutti
                  </button>
                </div>
                <div className="space-y-1 opacity-50">
                  {checked.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 bg-white rounded-xl px-3 py-2.5 shadow-sm border border-gray-50"
                    >
                      <button
                        onClick={() => toggleItem(item)}
                        className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 text-white text-xs"
                      >
                        ✓
                      </button>
                      <span className="text-sm text-gray-400 flex-1 line-through">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <FloatingActionButton onClick={() => setShowAddItem(true)} />

      {/* Add Item Modal */}
      <AddItemModal
        isOpen={showAddItem}
        onClose={() => setShowAddItem(false)}
        categories={categories}
        onSaved={loadData}
      />

      {/* Manage Categories Modal */}
      <ManageCategoriesModal
        isOpen={showManageCategories}
        onClose={() => setShowManageCategories(false)}
        categories={categories}
        onSaved={loadData}
      />

      {/* Manage Supermarkets Modal */}
      <ManageSupermarketsModal
        isOpen={showManageSupermarkets}
        onClose={() => setShowManageSupermarkets(false)}
        supermarkets={supermarkets}
        categories={categories}
        categoryOrders={categoryOrders}
        onSaved={loadData}
      />
    </PageContainer>
  );
}

// ── Add Item Modal ──────────────────────────────────

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: ShoppingCategory[];
  onSaved: () => void;
}

function AddItemModal({ isOpen, onClose, categories, onSaved }: AddItemModalProps) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    await supabase.from('shopping_items').insert({
      name: name.trim(),
      category_id: categoryId || null,
      created_by: user?.id,
    });

    setName('');
    setSaving(false);
    onSaved();
    // Don't close - allow adding multiple items quickly
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Aggiungi alla Spesa">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Cosa devi comprare?"
            autoFocus
            className="w-full px-3 py-3 rounded-xl border border-gray-200 text-base"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryId('')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                !categoryId
                  ? 'bg-gray-700 text-white'
                  : 'bg-gray-100 text-gray-500'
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
                  categoryId === cat.id
                    ? 'text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600'
                }`}
                style={
                  categoryId === cat.id
                    ? { backgroundColor: cat.color }
                    : undefined
                }
              >
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>
        </div>

        <Button type="submit" disabled={saving || !name.trim()} className="w-full" size="lg">
          {saving ? 'Aggiunta...' : '＋ Aggiungi'}
        </Button>
      </form>
    </Modal>
  );
}

// ── Manage Categories Modal ──────────────────────────────────

interface ManageCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: ShoppingCategory[];
  onSaved: () => void;
}

function ManageCategoriesModal({ isOpen, onClose, categories, onSaved }: ManageCategoriesModalProps) {
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('🛒');
  const [newColor, setNewColor] = useState('#6366F1');

  const PRESET_COLORS = [
    '#22C55E', '#F59E0B', '#3B82F6', '#EF4444', '#06B6D4',
    '#F97316', '#8B5CF6', '#EC4899', '#14B8A6', '#64748B',
  ];

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    const supabase = createClient();
    await supabase.from('shopping_categories').insert({
      name: newName.trim(),
      icon: newIcon,
      color: newColor,
      default_sort_order: categories.length + 1,
    });

    setNewName('');
    setNewIcon('🛒');
    onSaved();
  }

  async function deleteCategory(id: string) {
    const supabase = createClient();
    await supabase.from('shopping_categories').delete().eq('id', id);
    onSaved();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gestisci Categorie">
      <div className="space-y-4">
        {/* Existing categories */}
        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2"
            >
              <span className="text-lg">{cat.icon}</span>
              <span
                className="text-sm font-medium flex-1"
                style={{ color: cat.color }}
              >
                {cat.name}
              </span>
              <button
                onClick={() => deleteCategory(cat.id)}
                className="text-gray-300 hover:text-red-400 text-sm"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>

        {/* Add new category */}
        <form onSubmit={addCategory} className="space-y-3 border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-600">Nuova Categoria</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newIcon}
              onChange={(e) => setNewIcon(e.target.value)}
              className="w-14 px-2 py-2 rounded-xl border border-gray-200 text-center text-lg"
              maxLength={2}
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome categoria"
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewColor(c)}
                className={`w-7 h-7 rounded-full transition-all ${
                  newColor === c ? 'ring-2 ring-offset-1 ring-indigo-500 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <Button type="submit" size="sm" disabled={!newName.trim()}>
            ＋ Aggiungi Categoria
          </Button>
        </form>
      </div>
    </Modal>
  );
}

// ── Manage Supermarkets Modal ──────────────────────────────────

interface ManageSupermarketsModalProps {
  isOpen: boolean;
  onClose: () => void;
  supermarkets: SupermarketConfig[];
  categories: ShoppingCategory[];
  categoryOrders: SupermarketCategoryOrder[];
  onSaved: () => void;
}

function ManageSupermarketsModal({
  isOpen,
  onClose,
  supermarkets,
  categories,
  categoryOrders,
  onSaved,
}: ManageSupermarketsModalProps) {
  const [newName, setNewName] = useState('');
  const [editingSupermarket, setEditingSupermarket] = useState<string | null>(null);
  const [localOrders, setLocalOrders] = useState<{ category_id: string; sort_order: number }[]>([]);

  function startEditing(supermarketId: string) {
    setEditingSupermarket(supermarketId);
    const existing = categoryOrders.filter((o) => o.supermarket_id === supermarketId);
    const orders = categories.map((cat) => ({
      category_id: cat.id,
      sort_order: existing.find((o) => o.category_id === cat.id)?.sort_order ?? cat.default_sort_order,
    }));
    orders.sort((a, b) => a.sort_order - b.sort_order);
    setLocalOrders(orders);
  }

  function moveCategory(index: number, direction: 'up' | 'down') {
    const newOrders = [...localOrders];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrders.length) return;

    [newOrders[index], newOrders[targetIndex]] = [newOrders[targetIndex], newOrders[index]];
    // Reassign sort orders
    newOrders.forEach((o, i) => (o.sort_order = i + 1));
    setLocalOrders(newOrders);
  }

  async function saveOrders() {
    if (!editingSupermarket) return;
    const supabase = createClient();

    // Delete existing orders for this supermarket
    await supabase
      .from('supermarket_category_orders')
      .delete()
      .eq('supermarket_id', editingSupermarket);

    // Insert new orders
    await supabase.from('supermarket_category_orders').insert(
      localOrders.map((o) => ({
        supermarket_id: editingSupermarket,
        category_id: o.category_id,
        sort_order: o.sort_order,
      }))
    );

    setEditingSupermarket(null);
    onSaved();
  }

  async function addSupermarket(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    const supabase = createClient();
    await supabase.from('supermarket_configs').insert({ name: newName.trim() });
    setNewName('');
    onSaved();
  }

  async function deleteSupermarket(id: string) {
    const supabase = createClient();
    await supabase.from('supermarket_configs').delete().eq('id', id);
    onSaved();
  }

  function getCategoryById(id: string) {
    return categories.find((c) => c.id === id);
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Supermercati">
      <div className="space-y-4">
        {editingSupermarket ? (
          /* Editing category order for a supermarket */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-600">
                Ordine categorie per:{' '}
                {supermarkets.find((s) => s.id === editingSupermarket)?.name}
              </h3>
              <button
                onClick={() => setEditingSupermarket(null)}
                className="text-xs text-gray-400"
              >
                Annulla
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Usa le frecce per riordinare le categorie come sono disposte nel supermercato
            </p>
            <div className="space-y-1">
              {localOrders.map((order, index) => {
                const cat = getCategoryById(order.category_id);
                if (!cat) return null;
                return (
                  <div
                    key={order.category_id}
                    className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2"
                  >
                    <span className="text-sm text-gray-300 w-5">{index + 1}</span>
                    <span className="text-lg">{cat.icon}</span>
                    <span className="text-sm font-medium flex-1" style={{ color: cat.color }}>
                      {cat.name}
                    </span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => moveCategory(index, 'up')}
                        disabled={index === 0}
                        className="text-gray-400 hover:text-gray-600 disabled:opacity-20 text-xs leading-none"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => moveCategory(index, 'down')}
                        disabled={index === localOrders.length - 1}
                        className="text-gray-400 hover:text-gray-600 disabled:opacity-20 text-xs leading-none"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button onClick={saveOrders} className="w-full" size="md">
              💾 Salva Ordine
            </Button>
          </div>
        ) : (
          /* Supermarket list */
          <>
            <div className="space-y-2">
              {supermarkets.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5"
                >
                  <span className="text-lg">🏪</span>
                  <span className="text-sm font-medium flex-1">{s.name}</span>
                  <button
                    onClick={() => startEditing(s.id)}
                    className="text-xs text-indigo-500 font-medium px-2 py-1 rounded-lg hover:bg-indigo-50"
                  >
                    Ordine
                  </button>
                  <button
                    onClick={() => deleteSupermarket(s.id)}
                    className="text-gray-300 hover:text-red-400 text-sm"
                  >
                    🗑️
                  </button>
                </div>
              ))}
              {supermarkets.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">
                  Nessun supermercato configurato
                </p>
              )}
            </div>

            <form onSubmit={addSupermarket} className="flex gap-2 border-t border-gray-100 pt-4">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome supermercato"
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
              <Button type="submit" size="sm" disabled={!newName.trim()}>
                ＋
              </Button>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}

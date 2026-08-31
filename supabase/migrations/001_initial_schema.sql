-- ============================================
-- FamilyHub - Schema Iniziale
-- ============================================

-- Profili utente (estende auth.users)
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  telegram_chat_id bigint,
  created_at timestamptz DEFAULT now()
);

-- Trigger per creare profilo automaticamente al signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================
-- CALENDARIO
-- ============================================
CREATE TABLE calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  start_date date NOT NULL,
  start_time time,
  end_date date,
  end_time time,
  all_day boolean DEFAULT true,
  recurring text DEFAULT 'none' CHECK (recurring IN ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  recurring_end_date date,
  color text DEFAULT '#6366F1',
  reminder_minutes int DEFAULT 60,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- LISTA DELLA SPESA
-- ============================================
CREATE TABLE shopping_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366F1',
  icon text NOT NULL DEFAULT '🛒',
  default_sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE shopping_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category_id uuid REFERENCES shopping_categories(id) ON DELETE SET NULL,
  checked boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  checked_at timestamptz
);

CREATE TABLE supermarket_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE supermarket_category_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supermarket_id uuid REFERENCES supermarket_configs(id) ON DELETE CASCADE,
  category_id uuid REFERENCES shopping_categories(id) ON DELETE CASCADE,
  sort_order int NOT NULL DEFAULT 0,
  UNIQUE(supermarket_id, category_id)
);

-- ============================================
-- RISTORANTI
-- ============================================
CREATE TABLE restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  maps_url text,
  note text,
  visited boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- VIAGGI / POSTI
-- ============================================
CREATE TABLE trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  maps_url text,
  note text,
  visited boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- COSE DA FARE
-- ============================================
CREATE TABLE todo_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366F1',
  icon text NOT NULL DEFAULT '📋',
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE todos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category_id uuid REFERENCES todo_categories(id) ON DELETE SET NULL,
  deadline timestamptz,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  completed_by uuid REFERENCES profiles(id),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- RICETTE
-- ============================================
CREATE TABLE recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text,
  source_type text DEFAULT 'other' CHECK (source_type IN ('instagram', 'giallozafferano', 'other')),
  note text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- CODA NOTIFICHE TELEGRAM
-- ============================================
CREATE TABLE notification_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('calendar_reminder', 'todo_deadline')),
  reference_id uuid NOT NULL,
  message text NOT NULL,
  scheduled_at timestamptz NOT NULL,
  sent boolean DEFAULT false,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_notification_queue_pending
  ON notification_queue (scheduled_at)
  WHERE sent = false;

-- ============================================
-- RLS (Row Level Security)
-- Tutti i dati condivisi tra utenti autenticati
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE supermarket_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE supermarket_category_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE todo_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;

-- Policy: tutti gli utenti autenticati possono leggere tutto
CREATE POLICY "Utenti autenticati leggono tutto" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Utenti modificano il proprio profilo" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Macro per creare le policy CRUD su tutte le tabelle condivise
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'calendar_events', 'shopping_categories', 'shopping_items',
    'supermarket_configs', 'supermarket_category_orders',
    'restaurants', 'trips', 'todo_categories', 'todos', 'recipes',
    'notification_queue'
  ])
  LOOP
    EXECUTE format('CREATE POLICY "auth_select_%s" ON %I FOR SELECT TO authenticated USING (true)', tbl, tbl);
    EXECUTE format('CREATE POLICY "auth_insert_%s" ON %I FOR INSERT TO authenticated WITH CHECK (true)', tbl, tbl);
    EXECUTE format('CREATE POLICY "auth_update_%s" ON %I FOR UPDATE TO authenticated USING (true)', tbl, tbl);
    EXECUTE format('CREATE POLICY "auth_delete_%s" ON %I FOR DELETE TO authenticated USING (true)', tbl, tbl);
  END LOOP;
END $$;

-- ============================================
-- DATI INIZIALI
-- ============================================

-- Categorie spesa predefinite
INSERT INTO shopping_categories (name, color, icon, default_sort_order) VALUES
  ('Frutta e Verdura', '#22C55E', '🥬', 1),
  ('Pane e Cereali', '#F59E0B', '🍞', 2),
  ('Latticini e Fresco', '#3B82F6', '🧀', 3),
  ('Carne e Pesce', '#EF4444', '🥩', 4),
  ('Surgelati', '#06B6D4', '🧊', 5),
  ('Pasta e Riso', '#F97316', '🍝', 6),
  ('Condimenti e Conserve', '#8B5CF6', '🫒', 7),
  ('Snack e Dolci', '#EC4899', '🍪', 8),
  ('Bevande', '#14B8A6', '🥤', 9),
  ('Igiene e Casa', '#64748B', '🧹', 10);

-- Categorie todo predefinite
INSERT INTO todo_categories (name, color, icon, sort_order) VALUES
  ('Casa', '#F59E0B', '🏠', 1),
  ('Medico', '#EF4444', '🏥', 2),
  ('Pulizie', '#06B6D4', '🧹', 3),
  ('Burocrazia', '#8B5CF6', '📄', 4),
  ('Spese', '#22C55E', '💰', 5),
  ('Altro', '#64748B', '📌', 6);

-- Updated_at trigger per calendar_events
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

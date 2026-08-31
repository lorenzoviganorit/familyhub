-- ============================================
-- FamilyHub - Schema Iniziale
-- Usa schema dedicato "familyhub" per non
-- interferire con altri progetti sullo stesso DB
-- ============================================

CREATE SCHEMA IF NOT EXISTS familyhub;

-- ============================================
-- PROFILI (estende auth.users)
-- ============================================
CREATE TABLE familyhub.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  telegram_chat_id bigint,
  created_at timestamptz DEFAULT now()
);

-- Trigger per creare profilo automaticamente al signup
CREATE OR REPLACE FUNCTION familyhub.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO familyhub.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- NOTA: se hai già un trigger on_auth_user_created per un altro progetto,
-- usa un nome diverso per evitare conflitti
CREATE OR REPLACE TRIGGER on_auth_user_created_familyhub
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION familyhub.handle_new_user();

-- ============================================
-- CALENDARIO
-- ============================================
CREATE TABLE familyhub.calendar_events (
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
  created_by uuid REFERENCES familyhub.profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- LISTA DELLA SPESA
-- ============================================
CREATE TABLE familyhub.shopping_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366F1',
  icon text NOT NULL DEFAULT '🛒',
  default_sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE familyhub.shopping_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category_id uuid REFERENCES familyhub.shopping_categories(id) ON DELETE SET NULL,
  checked boolean DEFAULT false,
  created_by uuid REFERENCES familyhub.profiles(id),
  created_at timestamptz DEFAULT now(),
  checked_at timestamptz
);

CREATE TABLE familyhub.supermarket_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE familyhub.supermarket_category_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supermarket_id uuid REFERENCES familyhub.supermarket_configs(id) ON DELETE CASCADE,
  category_id uuid REFERENCES familyhub.shopping_categories(id) ON DELETE CASCADE,
  sort_order int NOT NULL DEFAULT 0,
  UNIQUE(supermarket_id, category_id)
);

-- ============================================
-- RISTORANTI
-- ============================================
CREATE TABLE familyhub.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  maps_url text,
  note text,
  visited boolean DEFAULT false,
  created_by uuid REFERENCES familyhub.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- VIAGGI / POSTI
-- ============================================
CREATE TABLE familyhub.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  maps_url text,
  note text,
  visited boolean DEFAULT false,
  created_by uuid REFERENCES familyhub.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- COSE DA FARE
-- ============================================
CREATE TABLE familyhub.todo_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366F1',
  icon text NOT NULL DEFAULT '📋',
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE familyhub.todos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category_id uuid REFERENCES familyhub.todo_categories(id) ON DELETE SET NULL,
  deadline timestamptz,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  completed_by uuid REFERENCES familyhub.profiles(id),
  created_by uuid REFERENCES familyhub.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- RICETTE
-- ============================================
CREATE TABLE familyhub.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text,
  source_type text DEFAULT 'other' CHECK (source_type IN ('instagram', 'giallozafferano', 'other')),
  note text,
  created_by uuid REFERENCES familyhub.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- CODA NOTIFICHE TELEGRAM
-- ============================================
CREATE TABLE familyhub.notification_queue (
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
  ON familyhub.notification_queue (scheduled_at)
  WHERE sent = false;

-- ============================================
-- RLS (Row Level Security)
-- ============================================
ALTER TABLE familyhub.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.shopping_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.supermarket_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.supermarket_category_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.todo_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE familyhub.notification_queue ENABLE ROW LEVEL SECURITY;

-- Policy: profili
CREATE POLICY "Utenti autenticati leggono tutto" ON familyhub.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Utenti modificano il proprio profilo" ON familyhub.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Policy CRUD per tutte le tabelle condivise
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
    EXECUTE format('CREATE POLICY "auth_select_%s" ON familyhub.%I FOR SELECT TO authenticated USING (true)', tbl, tbl);
    EXECUTE format('CREATE POLICY "auth_insert_%s" ON familyhub.%I FOR INSERT TO authenticated WITH CHECK (true)', tbl, tbl);
    EXECUTE format('CREATE POLICY "auth_update_%s" ON familyhub.%I FOR UPDATE TO authenticated USING (true)', tbl, tbl);
    EXECUTE format('CREATE POLICY "auth_delete_%s" ON familyhub.%I FOR DELETE TO authenticated USING (true)', tbl, tbl);
  END LOOP;
END $$;

-- ============================================
-- GRANT: esponi lo schema familyhub ai ruoli Supabase
-- Necessario perché Supabase di default cerca solo "public"
-- ============================================
GRANT USAGE ON SCHEMA familyhub TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA familyhub TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA familyhub TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA familyhub TO anon, authenticated, service_role;

-- Permetti ai futuri oggetti di essere accessibili
ALTER DEFAULT PRIVILEGES IN SCHEMA familyhub
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA familyhub
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA familyhub
  GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- ============================================
-- DATI INIZIALI
-- ============================================
INSERT INTO familyhub.shopping_categories (name, color, icon, default_sort_order) VALUES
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

INSERT INTO familyhub.todo_categories (name, color, icon, sort_order) VALUES
  ('Casa', '#F59E0B', '🏠', 1),
  ('Medico', '#EF4444', '🏥', 2),
  ('Pulizie', '#06B6D4', '🧹', 3),
  ('Burocrazia', '#8B5CF6', '📄', 4),
  ('Spese', '#22C55E', '💰', 5),
  ('Altro', '#64748B', '📌', 6);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION familyhub.update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON familyhub.calendar_events
  FOR EACH ROW EXECUTE FUNCTION familyhub.update_updated_at();

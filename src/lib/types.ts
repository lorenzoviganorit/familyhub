// ============================================
// FamilyHub - TypeScript Types
// ============================================

export interface Profile {
  id: string;
  display_name: string;
  telegram_chat_id: number | null;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  all_day: boolean;
  recurring: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  recurring_end_date: string | null;
  color: string;
  reminder_minutes: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShoppingCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
  default_sort_order: number;
  created_at: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  category_id: string | null;
  checked: boolean;
  created_by: string | null;
  created_at: string;
  checked_at: string | null;
  // Joined
  category?: ShoppingCategory;
}

export interface SupermarketConfig {
  id: string;
  name: string;
  created_at: string;
}

export interface SupermarketCategoryOrder {
  id: string;
  supermarket_id: string;
  category_id: string;
  sort_order: number;
}

export interface Restaurant {
  id: string;
  name: string;
  maps_url: string | null;
  note: string | null;
  visited: boolean;
  created_by: string | null;
  created_at: string;
}

export interface Trip {
  id: string;
  name: string;
  maps_url: string | null;
  note: string | null;
  visited: boolean;
  created_by: string | null;
  created_at: string;
}

export interface TodoCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
  sort_order: number;
  created_at: string;
}

export interface Todo {
  id: string;
  title: string;
  description: string | null;
  category_id: string | null;
  deadline: string | null;
  completed: boolean;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string | null;
  created_at: string;
  // Joined
  category?: TodoCategory;
}

export interface Recipe {
  id: string;
  name: string;
  url: string | null;
  source_type: 'instagram' | 'giallozafferano' | 'other';
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface NotificationQueueItem {
  id: string;
  type: 'calendar_reminder' | 'todo_deadline';
  reference_id: string;
  message: string;
  scheduled_at: string;
  sent: boolean;
  sent_at: string | null;
  created_at: string;
}

// Form types
export type CalendarEventForm = Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at' | 'created_by'>;
export type ShoppingItemForm = Pick<ShoppingItem, 'name' | 'category_id'>;
export type TodoForm = Omit<Todo, 'id' | 'created_at' | 'completed' | 'completed_at' | 'completed_by' | 'created_by' | 'category'>;
export type RestaurantForm = Omit<Restaurant, 'id' | 'created_at' | 'created_by'>;
export type TripForm = Omit<Trip, 'id' | 'created_at' | 'created_by'>;
export type RecipeForm = Omit<Recipe, 'id' | 'created_at' | 'created_by'>;

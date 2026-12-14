/**
 * Database schema type definitions for MessFinder_AI Supabase instance.
 * Single source of truth corresponding to existing tables.
 */

export interface Mess {
  id: string;
  name: string;
  description?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  contact_phone?: string;
  email?: string;
  monthly_price?: number;
  per_meal_price?: number;
  veg_nonveg?: string;
  cuisine?: string;
  cuisine_types?: string[];
  spice_level?: string;
  hygiene_score?: number;
  public_rating?: number;
  public_review_count?: number;
  rating?: number;
  total_reviews?: number;
  status?: string;
  opening_hours?: Record<string, string> | string;
  data_source?: string;
  source_url?: string;
  verification_status?: string;
  last_verified_at?: string;
  is_active?: boolean;
  owner_id?: string;
  service_type?: string;
  nearby_landmark?: string;
  meal_availability?: string;
  image_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface OwnerApplication {
  id: string;
  owner_id: string;
  owner_name: string;
  mess_name: string;
  email: string;
  phone: string;
  campus_area?: string | null;
  additional_notes?: string | null;
  status: 'pending' | 'approved' | 'rejected' | string;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface OwnerVerificationDocument {
  id: string;
  owner_id: string;
  mess_id?: string | null;
  document_type: 'fssai_licence' | 'business_verification' | 'other' | string;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size_bytes: number;
  verification_status: 'pending' | 'verified' | 'rejected' | string;
  admin_notes?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MessUpdate {
  id: string;
  mess_id: string;
  update_title?: string;
  update_content?: string;
  update_type?: string;
  effective_date?: string;
  created_at?: string;
}

export interface Menu {
  id: string;
  mess_id: string;
  day_of_week?: string;
  meal_type?: string;
  food_name?: string;
  description?: string;
  veg_nonveg?: string;
  available_days?: string[];
  image_url?: string;
  menu_items?: string[];
  items?: string[];
  special_items?: string[];
  price?: number;
  is_available?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MessStatus {
  id: string;
  mess_id: string;
  status?: 'open' | 'closed' | 'crowded' | 'limited_service' | string;
  current_status?: 'open' | 'closed' | 'crowded' | 'limited_service' | string;
  crowd_level?: 'low' | 'moderate' | 'high' | 'full' | string;
  wait_time_minutes?: number;
  last_verified_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  role?: 'student' | 'owner' | 'pending_owner' | 'rejected_owner' | 'admin' | string;
  created_at?: string;
  updated_at?: string;
}

export interface Review {
  id: string;
  mess_id: string;
  user_id: string;
  overall_rating?: number;
  rating?: number;
  taste_rating?: number;
  hygiene_rating?: number;
  quantity_rating?: number;
  comment?: string;
  photos?: string[];
  verified_student?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface StudentPreference {
  id?: string;
  user_id: string;
  diet?: string;
  min_budget?: number;
  max_budget?: number;
  preferred_cuisine?: string[];
  spice_level?: string;
  max_distance_km?: number;
  // Extended client-synced preference fields (and optional DB columns)
  diet_preference?: string;
  budget_min?: number;
  budget_max?: number;
  preferred_cuisines?: string[];
  spice_tolerance?: string;
  meal_frequency?: string;
  allergies?: string[];
  hygiene_preference?: string;
  min_rating?: number;
  created_at?: string;
  updated_at?: string;
}

export interface LearnedPreference {
  id: string;
  user_id: string;
  inferred_traits?: Record<string, unknown>;
  interaction_score?: number;
  preferred_mess_ids?: string[];
  confidence_score?: number;
  last_updated_at?: string;
}

export interface Feedback {
  id: string;
  user_id?: string;
  mess_id?: string;
  feedback_type?: string;
  rating?: number;
  category?: string;
  message?: string;
  status?: 'pending' | 'reviewed' | 'resolved' | string;
  created_at?: string;
}

export interface SavedMess {
  id: string;
  user_id: string;
  mess_id: string;
  notes?: string;
  created_at?: string;
}

export interface Recommendation {
  id: string;
  user_id: string;
  mess_id: string;
  match_score?: number;
  rationale?: string;
  ranking_order?: number;
  created_at?: string;
}

export interface MessQualityHistory {
  id: string;
  mess_id: string;
  hygiene_score?: number;
  consistency_score?: number;
  inspection_date?: string;
  notes?: string;
  reported_by?: string;
  created_at?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type?: string;
  is_read?: boolean;
  link?: string;
  created_at?: string;
}

export interface DataSource {
  id: string;
  name: string;
  source_type?: string;
  status?: 'active' | 'inactive' | 'synced' | 'error' | string;
  last_synced_at?: string;
  record_count?: number;
  config?: Record<string, unknown>;
}

export interface ReferenceLocation {
  id: string;
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  campus_name?: string;
  landmark_type?: string;
  created_at?: string;
}

export interface Database {
  public: {
    Tables: {
      messes: { Row: Mess; Insert: Partial<Mess>; Update: Partial<Mess> };
      mess_updates: { Row: MessUpdate; Insert: Partial<MessUpdate>; Update: Partial<MessUpdate> };
      menus: { Row: Menu; Insert: Partial<Menu>; Update: Partial<Menu> };
      mess_status: { Row: MessStatus; Insert: Partial<MessStatus>; Update: Partial<MessStatus> };
      users: { Row: User; Insert: Partial<User>; Update: Partial<User> };
      owner_applications: { Row: OwnerApplication; Insert: Partial<OwnerApplication>; Update: Partial<OwnerApplication> };
      owner_verification_documents: { Row: OwnerVerificationDocument; Insert: Partial<OwnerVerificationDocument>; Update: Partial<OwnerVerificationDocument> };
      reviews: { Row: Review; Insert: Partial<Review>; Update: Partial<Review> };
      student_preferences: { Row: StudentPreference; Insert: Partial<StudentPreference>; Update: Partial<StudentPreference> };
      learned_preferences: { Row: LearnedPreference; Insert: Partial<LearnedPreference>; Update: Partial<LearnedPreference> };
      feedback: { Row: Feedback; Insert: Partial<Feedback>; Update: Partial<Feedback> };
      saved_messes: { Row: SavedMess; Insert: Partial<SavedMess>; Update: Partial<SavedMess> };
      recommendations: { Row: Recommendation; Insert: Partial<Recommendation>; Update: Partial<Recommendation> };
      mess_quality_history: { Row: MessQualityHistory; Insert: Partial<MessQualityHistory>; Update: Partial<MessQualityHistory> };
      notifications: { Row: Notification; Insert: Partial<Notification>; Update: Partial<Notification> };
      data_sources: { Row: DataSource; Insert: Partial<DataSource>; Update: Partial<DataSource> };
      reference_locations: { Row: ReferenceLocation; Insert: Partial<ReferenceLocation>; Update: Partial<ReferenceLocation> };
    };
  };
}

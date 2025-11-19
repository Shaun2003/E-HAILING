import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: 'user' | 'driver';
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type DriverProfile = {
  id: string;
  license_number: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  vehicle_plate: string;
  vehicle_color: string;
  rating: number;
  total_rides: number;
  status: 'online' | 'offline' | 'busy';
  current_latitude: number | null;
  current_longitude: number | null;
  created_at: string;
  updated_at: string;
};

export type Ride = {
  id: string;
  user_id: string;
  driver_id: string | null;
  pickup_latitude: number;
  pickup_longitude: number;
  pickup_address: string;
  dropoff_latitude: number;
  dropoff_longitude: number;
  dropoff_address: string;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  fare: number;
  distance: number;
  estimated_duration: number;
  rating: number | null;
  feedback: string | null;
  created_at: string;
  accepted_at: string | null;
  started_at: string | null;
  completed_at: string | null;
};

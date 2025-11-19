/*
  # E-Hailing Application Database Schema

  ## Overview
  Creates a comprehensive database schema for an e-hailing application similar to Bolt/Uber.
  
  ## New Tables
  
  ### 1. profiles
  - `id` (uuid, primary key) - Links to auth.users
  - `email` (text) - User email
  - `full_name` (text) - User's full name
  - `phone` (text) - Contact number
  - `role` (text) - Either 'user' or 'driver'
  - `avatar_url` (text) - Profile picture URL
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 2. driver_profiles
  - `id` (uuid, primary key) - Links to profiles
  - `license_number` (text) - Driver's license number
  - `vehicle_make` (text) - Car manufacturer
  - `vehicle_model` (text) - Car model
  - `vehicle_year` (integer) - Manufacturing year
  - `vehicle_plate` (text) - License plate number
  - `vehicle_color` (text) - Car color
  - `rating` (numeric) - Average driver rating
  - `total_rides` (integer) - Total completed rides
  - `status` (text) - online/offline/busy
  - `current_latitude` (numeric) - Current location latitude
  - `current_longitude` (numeric) - Current location longitude
  - `created_at` (timestamptz) - Profile creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 3. rides
  - `id` (uuid, primary key) - Unique ride identifier
  - `user_id` (uuid) - References profiles.id
  - `driver_id` (uuid) - References profiles.id (nullable until assigned)
  - `pickup_latitude` (numeric) - Pickup location latitude
  - `pickup_longitude` (numeric) - Pickup location longitude
  - `pickup_address` (text) - Pickup address
  - `dropoff_latitude` (numeric) - Destination latitude
  - `dropoff_longitude` (numeric) - Destination longitude
  - `dropoff_address` (text) - Destination address
  - `status` (text) - pending/accepted/in_progress/completed/cancelled
  - `fare` (numeric) - Ride fare amount
  - `distance` (numeric) - Distance in kilometers
  - `estimated_duration` (integer) - Estimated duration in minutes
  - `rating` (integer) - Ride rating (1-5)
  - `feedback` (text) - User feedback
  - `created_at` (timestamptz) - Ride request timestamp
  - `accepted_at` (timestamptz) - When driver accepted
  - `started_at` (timestamptz) - When ride started
  - `completed_at` (timestamptz) - When ride completed
  
  ### 4. ride_requests
  - `id` (uuid, primary key) - Request identifier
  - `ride_id` (uuid) - References rides.id
  - `driver_id` (uuid) - References profiles.id
  - `status` (text) - pending/accepted/declined/expired
  - `created_at` (timestamptz) - Request sent timestamp
  - `responded_at` (timestamptz) - Response timestamp
  
  ## Security
  - Enable RLS on all tables
  - Users can read/update their own profiles
  - Drivers can read/update their driver profiles
  - Users can create rides and view their own rides
  - Drivers can view available rides and their assigned rides
  - Drivers can update rides they're assigned to
  - Appropriate policies for ride_requests table
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  phone text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'driver')),
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create driver_profiles table
CREATE TABLE IF NOT EXISTS driver_profiles (
  id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  license_number text NOT NULL,
  vehicle_make text NOT NULL,
  vehicle_model text NOT NULL,
  vehicle_year integer NOT NULL,
  vehicle_plate text NOT NULL UNIQUE,
  vehicle_color text NOT NULL,
  rating numeric DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  total_rides integer DEFAULT 0,
  status text DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'busy')),
  current_latitude numeric,
  current_longitude numeric,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create rides table
CREATE TABLE IF NOT EXISTS rides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  driver_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  pickup_latitude numeric NOT NULL,
  pickup_longitude numeric NOT NULL,
  pickup_address text NOT NULL,
  dropoff_latitude numeric NOT NULL,
  dropoff_longitude numeric NOT NULL,
  dropoff_address text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'in_progress', 'completed', 'cancelled')),
  fare numeric NOT NULL,
  distance numeric NOT NULL,
  estimated_duration integer NOT NULL,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  feedback text,
  created_at timestamptz DEFAULT now(),
  accepted_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz
);

-- Create ride_requests table
CREATE TABLE IF NOT EXISTS ride_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz DEFAULT now(),
  responded_at timestamptz
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE ride_requests ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Driver profiles policies
CREATE POLICY "Anyone can view driver profiles"
  ON driver_profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Drivers can insert their own profile"
  ON driver_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  );

CREATE POLICY "Drivers can update their own profile"
  ON driver_profiles FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  )
  WITH CHECK (
    auth.uid() = id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  );

-- Rides policies
CREATE POLICY "Users can view their own rides"
  ON rides FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR auth.uid() = driver_id);

CREATE POLICY "Drivers can view pending rides"
  ON rides FOR SELECT
  TO authenticated
  USING (
    status = 'pending' AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  );

CREATE POLICY "Users can create rides"
  ON rides FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'user')
  );

CREATE POLICY "Drivers can update assigned rides"
  ON rides FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = driver_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  )
  WITH CHECK (
    auth.uid() = driver_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  );

CREATE POLICY "Users can update their own rides"
  ON rides FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Ride requests policies
CREATE POLICY "Drivers can view their ride requests"
  ON ride_requests FOR SELECT
  TO authenticated
  USING (
    auth.uid() = driver_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  );

CREATE POLICY "System can create ride requests"
  ON ride_requests FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Drivers can update their ride requests"
  ON ride_requests FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = driver_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  )
  WITH CHECK (
    auth.uid() = driver_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'driver')
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_driver_profiles_status ON driver_profiles(status);
CREATE INDEX IF NOT EXISTS idx_rides_status ON rides(status);
CREATE INDEX IF NOT EXISTS idx_rides_user_id ON rides(user_id);
CREATE INDEX IF NOT EXISTS idx_rides_driver_id ON rides(driver_id);
CREATE INDEX IF NOT EXISTS idx_ride_requests_ride_id ON ride_requests(ride_id);
CREATE INDEX IF NOT EXISTS idx_ride_requests_driver_id ON ride_requests(driver_id);
CREATE INDEX IF NOT EXISTS idx_ride_requests_status ON ride_requests(status);
-- HealthifyMe Clone — Supabase Schema
-- Run this in your Supabase SQL editor

-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  avatar_url text,
  height_cm numeric,
  weight_kg numeric,
  age integer,
  gender text check (gender in ('male', 'female')),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')) default 'moderate',
  goal text check (goal in ('lose', 'maintain', 'gain')) default 'maintain',
  daily_calorie_target integer default 2000,
  daily_protein_target integer default 150,
  daily_carb_target integer default 200,
  daily_fat_target integer default 67,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Food logs
create table if not exists public.food_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  logged_at date not null default current_date,
  meal_type text check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')) not null,
  food_description text not null,
  calories numeric not null,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric default 0,
  created_at timestamptz default now()
);

-- Weight logs
create table if not exists public.weight_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  logged_at date not null default current_date,
  weight_kg numeric not null,
  created_at timestamptz default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.food_logs enable row level security;
alter table public.weight_logs enable row level security;

-- Profile policies
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Food log policies
create policy "Users can view own food logs"
  on public.food_logs for select using (auth.uid() = user_id);

create policy "Users can insert own food logs"
  on public.food_logs for insert with check (auth.uid() = user_id);

create policy "Users can delete own food logs"
  on public.food_logs for delete using (auth.uid() = user_id);

-- Weight log policies
create policy "Users can view own weight logs"
  on public.weight_logs for select using (auth.uid() = user_id);

create policy "Users can insert own weight logs"
  on public.weight_logs for insert with check (auth.uid() = user_id);

create policy "Users can delete own weight logs"
  on public.weight_logs for delete using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Indexes for performance
create index if not exists food_logs_user_date_idx on public.food_logs(user_id, logged_at desc);
create index if not exists weight_logs_user_date_idx on public.weight_logs(user_id, logged_at desc);

-- FitnessTrek workout tracking schema
-- Append-only migration. Existing profiles and meals remain untouched.
-- Run this file in the Supabase SQL Editor after 001_initial_schema.sql.

create table if not exists public.exercise_library (
    id uuid primary key default gen_random_uuid(),
    name text not null unique,
    category text not null check (category in ('strength', 'cardio', 'mobility')),
    muscle_group text,
    equipment text,
    instructions text,
    is_system boolean not null default true,
    created_at timestamptz not null default now()
);

create table if not exists public.workout_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null default 'Workout',
    started_at timestamptz not null default now(),
    ended_at timestamptz,
    duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
    notes text,
    status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'cancelled')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.workout_exercises (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references public.workout_sessions(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    exercise_id uuid references public.exercise_library(id) on delete set null,
    exercise_name text not null,
    muscle_group text,
    sort_order integer not null default 0,
    notes text,
    created_at timestamptz not null default now()
);

create table if not exists public.workout_sets (
    id uuid primary key default gen_random_uuid(),
    workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    set_number integer not null check (set_number > 0),
    reps integer check (reps is null or reps >= 0),
    weight_kg numeric(8,2) check (weight_kg is null or weight_kg >= 0),
    duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
    distance_km numeric(8,3) check (distance_km is null or distance_km >= 0),
    is_completed boolean not null default false,
    created_at timestamptz not null default now(),
    unique (workout_exercise_id, set_number)
);

create table if not exists public.cardio_entries (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    session_id uuid references public.workout_sessions(id) on delete set null,
    activity_name text not null,
    duration_seconds integer not null check (duration_seconds > 0),
    distance_km numeric(8,3) check (distance_km is null or distance_km >= 0),
    intensity text check (intensity is null or intensity in ('low', 'moderate', 'high')),
    estimated_calories integer check (estimated_calories is null or estimated_calories >= 0),
    notes text,
    performed_at timestamptz not null default now(),
    created_at timestamptz not null default now()
);

create index if not exists workout_sessions_user_started_idx
    on public.workout_sessions (user_id, started_at desc);
create index if not exists workout_exercises_session_idx
    on public.workout_exercises (session_id, sort_order);
create index if not exists workout_sets_exercise_idx
    on public.workout_sets (workout_exercise_id, set_number);
create index if not exists cardio_entries_user_performed_idx
    on public.cardio_entries (user_id, performed_at desc);

alter table public.exercise_library enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sets enable row level security;
alter table public.cardio_entries enable row level security;

-- System exercise catalogue is readable by signed-in users. Only service-side
-- administrators should add shared catalogue rows; users can still log custom
-- exercise names in workout_exercises.
drop policy if exists "Authenticated users can read exercise library" on public.exercise_library;
create policy "Authenticated users can read exercise library" on public.exercise_library
    for select to authenticated using (true);

drop policy if exists "Users can manage own workout sessions" on public.workout_sessions;
create policy "Users can manage own workout sessions" on public.workout_sessions
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can manage own workout exercises" on public.workout_exercises;
create policy "Users can manage own workout exercises" on public.workout_exercises
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can manage own workout sets" on public.workout_sets;
create policy "Users can manage own workout sets" on public.workout_sets
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can manage own cardio entries" on public.cardio_entries;
create policy "Users can manage own cardio entries" on public.cardio_entries
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Small starter catalogue. These are exercise definitions, not user workout data.
insert into public.exercise_library (name, category, muscle_group, equipment)
values
    ('Bench Press', 'strength', 'Chest', 'Barbell'),
    ('Incline Dumbbell Press', 'strength', 'Chest', 'Dumbbells'),
    ('Lat Pulldown', 'strength', 'Back', 'Cable machine'),
    ('Seated Cable Row', 'strength', 'Back', 'Cable machine'),
    ('Shoulder Press', 'strength', 'Shoulders', 'Dumbbells'),
    ('Lateral Raise', 'strength', 'Shoulders', 'Dumbbells'),
    ('Biceps Curl', 'strength', 'Biceps', 'Dumbbells'),
    ('Triceps Pushdown', 'strength', 'Triceps', 'Cable machine'),
    ('Squat', 'strength', 'Legs', 'Barbell'),
    ('Leg Press', 'strength', 'Legs', 'Machine'),
    ('Leg Curl', 'strength', 'Hamstrings', 'Machine'),
    ('Treadmill Walk', 'cardio', 'Cardio', 'Treadmill'),
    ('Cycling', 'cardio', 'Cardio', 'Stationary bike'),
    ('Elliptical', 'cardio', 'Cardio', 'Elliptical')
on conflict (name) do nothing;

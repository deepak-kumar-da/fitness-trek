-- FitnessTrek: initial account profile and food diary schema
-- Run this migration in the Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    display_name text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.meals (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    meal_date date not null default current_date,
    meal_type text not null default 'Snack'
        check (meal_type in ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
    food_name text not null,
    serving_size_g numeric(10,2) not null default 100 check (serving_size_g > 0),
    quantity_g numeric(10,2) not null check (quantity_g > 0),
    servings numeric(10,3) not null default 1 check (servings > 0),
    calories numeric(10,2) not null default 0 check (calories >= 0),
    protein_g numeric(10,2) not null default 0 check (protein_g >= 0),
    carbs_g numeric(10,2) not null default 0 check (carbs_g >= 0),
    fat_g numeric(10,2) not null default 0 check (fat_g >= 0),
    fiber_g numeric(10,2) not null default 0 check (fiber_g >= 0),
    sugar_g numeric(10,2) not null default 0 check (sugar_g >= 0),
    saturated_fat_g numeric(10,2) not null default 0 check (saturated_fat_g >= 0),
    salt_g numeric(10,2) not null default 0 check (salt_g >= 0),
    created_at timestamptz not null default now()
);

create index if not exists meals_user_date_idx
    on public.meals (user_id, meal_date, created_at desc);

alter table public.profiles enable row level security;
alter table public.meals enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
    for select using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
    for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
    for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users can read own meals" on public.meals;
create policy "Users can read own meals" on public.meals
    for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own meals" on public.meals;
create policy "Users can insert own meals" on public.meals
    for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own meals" on public.meals;
create policy "Users can update own meals" on public.meals
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can delete own meals" on public.meals;
create policy "Users can delete own meals" on public.meals
    for delete using (auth.uid() = user_id);

-- Create a profile row automatically for every new Auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (id, display_name)
    values (
        new.id,
        coalesce(new.raw_user_meta_data ->> 'display_name', new.email)
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();

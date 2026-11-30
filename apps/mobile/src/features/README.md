# Feature modules

Build each product area as a self-contained feature module here. Suggested modules:
- auth
- diary
- scanner
- meal-builder
- workouts
- recipes
- fasting
- lifestyle
- progress
- coach

Each feature should keep its UI, hooks, validation and feature-specific types together. Shared primitives belong in src/components. Keep Supabase access behind src/lib services and enforce RLS in the database.

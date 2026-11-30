# FitnessTrek — Streamlit to Expo migration

## Decision
Move the product UI to a universal React Native + Expo application using Expo Router. One TypeScript application targets Android, iOS and web. Vercel is the initial preferred web host; Expo Application Services (EAS) will produce mobile builds.

## Non-destructive migration policy
- Keep the existing Streamlit app and Python services while the Expo app is built and verified.
- Do not delete or rename the existing Supabase project, tables, policies or migrations.
- Add database changes as new, ordered migrations.
- Port business logic deliberately; do not copy Streamlit-specific code into the mobile app.
- Do not bypass Supabase Row Level Security.

## Repository inspection findings (2026-11-30)
- Streamlit prototype: streamlit_app.py and app_pages/.
- Existing Supabase integration: database/client.py, database/auth.py and database/queries.py.
- Initial SQL migration: supabase/migrations/001_initial_schema.sql.
- Existing meals table supports basic diary fields and per-user RLS.
- Reusable logic/reference: services/nutrition_engine.py, services/barcode_service.py and services/nutrition_label_ocr.py.
- Temporary Streamlit diary is session-only and is not production persistence.
- Authentication UI was postponed after email-verification rate limits; verify Supabase Auth configuration before enabling sign-up in the new client.

## Target repository structure
```text
apps/
  mobile/                 # Expo Router: Android, iOS and web
    app/                  # File-based routes and tab navigation
    src/
      components/         # Shared UI
      features/           # Feature modules
      lib/                # Supabase and API clients
      theme/              # Design tokens
      types/              # Shared TypeScript types
    assets/
    .env.example
    app.json
    package.json
services/                 # Existing Python logic; later FastAPI service
supabase/
  migrations/             # Append-only database migrations
  tests/
docs/
  MIGRATION_PLAN.md
  DATABASE_SCHEMA.md
  UI_DESIGN.md
  DEVELOPMENT_LOG.md
```

## Phase 0 — scaffold
- [x] Inspect repository and initial database schema.
- [x] Create Expo Router application directory.
- [x] Add Android/iOS/web app configuration.
- [x] Add initial route and tab shell (Tracker, Fasting, Scan, Recipes, Progress).
- [x] Add design tokens and Supabase client factory.
- [x] Preserve Streamlit and Python code.
- [ ] Install dependencies and run Expo locally.
- [ ] Verify Android device/emulator and web startup.
- [ ] Configure EAS project and Vercel deployment.

## Phase 1 — foundation
1. Finish responsive app shell and design system.
2. Implement Supabase authentication with secure session persistence and existing RLS.
3. Expand schema for profiles, goals, meals/meal items, recipes, workouts/sets, cardio, hydration, weight, mood and fasting.
4. Port nutrition calculations to TypeScript and add unit tests.
5. Implement camera modes: food photo, continuous barcode scan, nutrition-label capture/OCR.
6. Add Smart Meal Builder and verified food-recognition integration.
7. Add workouts, recipes, fasting, lifestyle and progress analytics.
8. Add end-to-end tests, accessibility, offline/error states, app-store builds and web deployment.

## Data integrity and privacy
- Food-photo predictions and portions must be user-confirmed; image recognition must not claim to measure exact grams.
- Label OCR is assistive; users verify every extracted value.
- Barcode data is sourced from Open Food Facts and may be incomplete.
- Never fabricate nutrition, workouts, weight, hydration or progress.
- Keep exercise calories separate from food intake and prevent double counting.
- All user-owned records require RLS.
- Keep service-role credentials exclusively on trusted server infrastructure.
- Free-tier limits can change; do not promise permanent zero-cost hosting.

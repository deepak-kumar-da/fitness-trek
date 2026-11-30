# FitnessTrek
AI-powered fitness and nutrition companion.

## Current development
The original Streamlit prototype remains available while the product is being migrated to a universal React Native + Expo application.

- New app: [apps/mobile](apps/mobile)
- Migration plan: [docs/MIGRATION_PLAN.md](docs/MIGRATION_PLAN.md)
- Existing Streamlit prototype: streamlit_app.py

## Platforms
The Expo application is being prepared for Android, iOS and web from a shared TypeScript codebase. The planned website host is Vercel; mobile builds will use Expo Application Services.

## Data and privacy
Supabase is the planned shared backend. Client apps must use only the public anon/publishable key and must rely on Row Level Security. Never commit secrets or service-role credentials.

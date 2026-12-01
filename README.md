# FitnessTrek
AI-powered fitness and nutrition companion.

## Current development
The original Streamlit prototype remains available while the product is being migrated to a universal React Native + Expo application.

- New app: [apps/mobile](apps/mobile)
- Migration plan: [docs/MIGRATION_PLAN.md](docs/MIGRATION_PLAN.md)
- Existing Streamlit prototype: streamlit_app.py

## Food database

The active food-search implementation is in the Expo app's Recipes screen, not the legacy Streamlit prototype. It searches FatSecret first and uses USDA FoodData Central as a generic-food fallback. Serving calculations, source attribution, regional coverage limits and deployment steps are documented in [docs/FOOD_DATA_SOURCES.md](docs/FOOD_DATA_SOURCES.md) and [docs/FATSECRET_SETUP.md](docs/FATSECRET_SETUP.md).

## Platforms
The Expo application is being prepared for Android, iOS and web from a shared TypeScript codebase. The planned website host is Vercel; mobile builds will use Expo Application Services.

## Data and privacy
Supabase is the planned shared backend. Client apps must use only the public anon/publishable key and must rely on Row Level Security. Never commit secrets or service-role credentials.

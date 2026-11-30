# FitnessTrek — Expo application

Universal app for Android, iOS and web, built with Expo Router and TypeScript.

## Requirements
- Node.js 22.13 or newer
- npm
- Expo Go on an Android device for the first device preview, or an Android emulator
- An Expo account for cloud mobile builds

## Setup
From this directory:

```bash
npm install
cp .env.example .env
# Add the Supabase project URL and public anon/publishable key to .env.
npx expo install --fix
npx expo start
```

Press a for Android, i for the iOS simulator (macOS required), or w for web.

## Web build
```bash
npm run web:build
```

The static export is written to dist/. For Vercel, use apps/mobile as the project root, npm run web:build as the build command, and dist as the output directory.

## Security
- Never commit .env.
- Never put a Supabase service-role key in an Expo app.
- Enforce ownership with Supabase Row Level Security.
- Validate nutrition values and portions before saving.

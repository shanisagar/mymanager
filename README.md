# Caretaka

Apartment management for owners, managers, cleaners and tenants. Plan: `docs/superpowers/plans/`.

## Run
```bash
cp .env.example .env   # fill in your Supabase URL and anon key
npm install
npm run dev
npm test
```
Database setup: `supabase/README.md`.

## First-time setup (owner's steps)
1. Create a free project at supabase.com.
2. SQL editor: run `supabase/migrations/0001…0004` in order (or the combined file).
3. Authentication → Providers → Email on (turn "Confirm email" off while testing).
4. Sign up in the app, then make yourself super admin (see `supabase/README.md`).
5. Put the project URL and anon key in `.env` locally, and in GitHub → Settings → Variables as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the deploy.
6. GitHub → Settings → Pages → Source: GitHub Actions.

## Roles
Super admin → manager → cleaner / tenant, plus an optional view-only owner. Only the super admin creates properties and assigns the first manager (Admin overview page). See `supabase/README.md`.

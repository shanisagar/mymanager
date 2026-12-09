# Supabase

Run the files in `migrations/` in order in the Supabase SQL editor (`0001`, `0002`, `0003`)
First super admin: sign up in the app, then run `insert into super_admins(user_id) select id from auth.users where email = 'you@example.com';`.
Access rules are tested without a Supabase account: `npm test` runs them in PGlite (`tests/db`).
Sign-in settings: Authentication → Providers → Email on; for quick testing turn "Confirm email" off.

# Supabase

Run the files in `migrations/` in order in the Supabase SQL editor (`0001` to `0004`)
First super admin: sign up in the app, then run `insert into super_admins(user_id) select id from auth.users where email = 'you@example.com';`.
Access rules are tested without a Supabase account: `npm test` runs them in PGlite (`tests/db`).
Sign-in settings: Authentication → Providers → Email on; for quick testing turn "Confirm email" off.

## Who can do what (after 0004)
| Role | Can do |
|---|---|
| Super admin | Everything, everywhere. Only person who can create or delete properties. Set up by hand in the SQL editor. |
| Manager | Full control of their own properties: edit the property, units, tenants, invite tenants / cleaners / managers, remove people (not themselves or the owner). Sees only their own properties. |
| Owner | View-only: sees the property, units, tenants and people. Invited by a super admin. |
| Cleaner | Sees the property's units. More comes in the cleaner phase. |
| Tenant | Sees only their own unit and their own tenant record. |

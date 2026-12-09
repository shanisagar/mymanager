# Phase 1 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An owner logs in, adds a property, units and a tenant by name, sends an invite link, and the tenant who accepts it sees only their own unit.

**Architecture:** Single-page React app talking straight to Supabase (Auth, Postgres, Storage later). All access rules live in Postgres row-level security keyed on a `memberships` table (person, property, role), so one person can hold different roles in different properties. Database rules are tested in-process with PGlite, with no Supabase account needed.

**Tech Stack:** Vite, React, TypeScript, react-router, @supabase/supabase-js, Vitest, @electric-sql/pglite.

**Spec:** `docs/superpowers/specs/2026-12-09-apartment-manager-design.md` (Phase 1 only).

## Global Constraints

- A super admin (table `super_admins`, added by hand in the SQL editor) sees and can change everything; nobody can grant it from the app.
- Roles are exactly: `owner`, `manager`, `cleaner`, `tenant`.
- Every record belongs to a property; access is decided by `memberships` rows, never by a role stored on the profile.
- Owners and managers can add a tenant by name before that person has a login.
- No credentials in code. The Supabase URL and anon key come from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Phone-first layout: usable at 360px width.
- Out of scope in Phase 1: media upload, chat, inspections, maintenance, payments.

## Review Focus

- A tenant must not read another unit's data, even by guessing its id (tested in Task 2).
- A user with no memberships sees an empty state, not an error (Task 4).
- An invite link used twice, or after expiry, must fail without creating a second membership (Task 5).
- A user who is tenant in property A and manager in property B sees the right data in each (Task 2).
- Removing a membership immediately removes access (Task 2).

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/lib/supabase.ts`, `.env.example`, `.gitignore`, `.github/workflows/check.yml`, `README.md`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `supabase` (the configured client) exported from `src/lib/supabase.ts`; npm scripts `dev`, `build`, `test`.

- [ ] **Step 1: Write the failing test** in `src/App.test.tsx`: render `<App />` inside a `MemoryRouter` and assert the text "My Manager" is present.
- [ ] **Step 2: Run** `npx vitest run` and confirm it fails (no App yet).
- [ ] **Step 3: Scaffold** Vite React-TS, add react-router, supabase-js, vitest, @testing-library/react, jsdom. `src/lib/supabase.ts` reads the two `VITE_` variables and throws a clear error if either is missing outside tests.
- [ ] **Step 4: Run** `npm test && npm run build`; expect both to pass.
- [ ] **Step 5: Add** `check.yml` (install, test, build on push and PR), `.env.example` with the two variable names, a README with run steps.
- [ ] **Step 6: Commit** `feat: project scaffold`.

### Task 2: Database schema and access rules

**Files:**
- Create: `supabase/migrations/0001_foundation.sql`, `supabase/README.md`
- Test: `tests/db/access.test.ts` (PGlite)

**Interfaces:**
- Produces tables: `profiles(id uuid pk = auth user, name, phone)`, `properties(id, name, address, created_by)`, `units(id, property_id, label)`, `memberships(id, property_id, user_id, role, unit_id null)`, `tenants(id, property_id, unit_id, name, phone, email, user_id null, lease_start, lease_end)`, `invites(id, property_id, tenant_id, token unique, role, expires_at, used_at)`.
- Produces SQL functions: `is_member(p uuid, roles text[]) returns boolean`; `create_property(name text, address text) returns uuid` (creates the property and the caller's `owner` membership); `accept_invite(token text) returns uuid` (property id).

- [ ] **Step 1: Write failing tests** in `tests/db/access.test.ts`, each simulating a user by setting `request.jwt.claim.sub`:
  - `owner sees own property and units`
  - `tenant sees only their own unit and tenant row, not a neighbour's`
  - `user with no memberships sees zero rows`
  - `tenant in property A and manager in property B sees A's own unit and all of B`
  - `deleting a membership removes access immediately`
  - `only owner and manager can insert units and tenants; tenant insert is rejected`
- [ ] **Step 2: Run** `npx vitest run tests/db` and confirm failure.
- [ ] **Step 3: Write the migration.** Enable RLS on every table; policies call `is_member`. Tenant policies restrict `units` and `tenants` to the row matching their membership's `unit_id`. Shim `auth.uid()` in the test setup the way Supabase defines it.
- [ ] **Step 4: Run** the tests; expect all pass.
- [ ] **Step 5: Commit** `feat: schema and row-level security`.

### Task 3: Login and session

**Files:**
- Create: `src/auth/AuthProvider.tsx`, `src/auth/useAuth.ts`, `src/pages/Login.tsx`, `src/auth/RequireAuth.tsx`
- Modify: `src/App.tsx`
- Test: `src/auth/RequireAuth.test.tsx`

**Interfaces:**
- Consumes: `supabase` from Task 1.
- Produces: `useAuth(): { user: User | null; loading: boolean; signIn(email, password): Promise<void>; signUp(email, password, name): Promise<void>; signOut(): Promise<void> }`; `<RequireAuth>` redirects to `/login` when there is no user.

- [ ] **Step 1: Write failing tests:** `redirects to /login when signed out`, `renders children when signed in`, `shows nothing while loading` (mock `useAuth`).
- [ ] **Step 2: Run, confirm failure.**
- [ ] **Step 3: Implement** the provider (listens to `onAuthStateChange`), the Login page (email + password, sign in and sign up, error message on failure), and the guarded routes.
- [ ] **Step 4: Run** tests; pass.
- [ ] **Step 5: Commit** `feat: login and session`.

### Task 4: Properties and units (owner)

**Files:**
- Create: `src/data/properties.ts`, `src/pages/Properties.tsx`, `src/pages/PropertyDetail.tsx`
- Test: `src/data/properties.test.ts`, `src/pages/Properties.test.tsx`

**Interfaces:**
- Consumes: `supabase`, `create_property` from Task 2.
- Produces: `listProperties(): Promise<Property[]>`, `createProperty(name, address): Promise<string>`, `listUnits(propertyId): Promise<Unit[]>`, `createUnit(propertyId, label): Promise<Unit>`.

- [ ] **Step 1: Write failing tests:** `lists properties`, `createProperty calls the create_property rpc with name and address`, `shows an empty state with an "Add your first property" button when the list is empty`, `adding a unit shows it in the list`.
- [ ] **Step 2: Run, confirm failure.**
- [ ] **Step 3: Implement** the data functions (thin wrappers on the client) and pages. A property page lists units; the owner and manager see add buttons, others do not.
- [ ] **Step 4: Run** tests; pass.
- [ ] **Step 5: Commit** `feat: properties and units`.

### Task 5: Tenants and invites

**Files:**
- Create: `src/data/tenants.ts`, `src/pages/Tenants.tsx`, `src/pages/AcceptInvite.tsx`
- Modify: `src/App.tsx` (route `/invite/:token`)
- Test: `src/data/tenants.test.ts`, `tests/db/invites.test.ts`

**Interfaces:**
- Consumes: `accept_invite` from Task 2.
- Produces: `addTenant(propertyId, unitId, { name, phone?, email? }): Promise<Tenant>`, `createInvite(tenantId): Promise<string>` (returns the full invite URL), `acceptInvite(token): Promise<string>`.

- [ ] **Step 1: Write failing DB tests** in `tests/db/invites.test.ts`: `accept_invite creates a tenant membership and links tenants.user_id`, `second use of the same token fails and creates no second membership`, `expired token fails`, `token for another property gives no access to this one`.
- [ ] **Step 2: Write failing client tests:** `addTenant inserts a tenant with only a name`, `createInvite returns a URL ending in the token`.
- [ ] **Step 3: Run, confirm failure.**
- [ ] **Step 4: Implement** `accept_invite` in a new migration `0003_invites.sql` (security definer, single transaction, sets `used_at`), the client functions, and the pages. Invite expiry is 14 days.
- [ ] **Step 5: Run** tests; pass.
- [ ] **Step 6: Commit** `feat: tenants and invites`.

### Task 6: Role-aware home and manager invites

**Files:**
- Create: `src/pages/Home.tsx`, `src/data/memberships.ts`
- Modify: `src/App.tsx`, `src/pages/PropertyDetail.tsx`
- Test: `src/pages/Home.test.tsx`

**Interfaces:**
- Consumes: `listProperties`, `listUnits`.
- Produces: `isSuperAdmin(): Promise<boolean>` (calls rpc `is_super_admin`); `myRoles(): Promise<{ propertyId: string; role: Role; unitId: string | null }[]>`, `type Role = "owner" | "manager" | "cleaner" | "tenant"`.

- [ ] **Step 1: Write failing tests:** `owner home lists all properties`, `super admin home lists every property and shows a "Super admin" label`, `tenant home shows only their unit and no add buttons`, `person with no memberships sees "Ask your owner for an invite link"`.
- [ ] **Step 2: Run, confirm failure.**
- [ ] **Step 3: Implement** the home page choosing its view from `myRoles()`. Add "invite manager" and "invite cleaner" on the property page, reusing the invite function with a `role` argument.
- [ ] **Step 4: Run** `npm test && npm run build`; both pass.
- [ ] **Step 5: Commit** `feat: role-aware home`.

### Task 7: Hosting and first run

- [ ] **Step 1:** Create the Supabase project (owner does this), run `0001`, `0002` and `0003` in the SQL editor, put the URL and anon key in GitHub repository variables.
- [ ] **Step 2:** Add a deploy workflow to GitHub Pages or Cloudflare Pages (owner picks) that builds with those variables.
- [ ] **Step 3:** Manual check on a phone: sign up as owner, add a property, a unit and a tenant, copy the invite link, open it in a private window, sign up as the tenant, confirm only that unit is visible.
- [ ] **Step 4: Commit** `ci: deploy workflow`.

---

## Self-review notes

- Spec coverage for Phase 1: logins and roles (Tasks 3, 6), row-level security (2), properties and units (4), tenants by name and invites (5). Maintenance, inspections, chat and cleaner flow are later phases by design.
- Names used across tasks match: `is_member`, `create_property`, `accept_invite`, `Role`, `myRoles`.

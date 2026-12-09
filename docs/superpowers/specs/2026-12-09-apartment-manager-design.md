# Apartment Manager: build plan

Status: draft plan. These are my calls, not agreed with you. Say what to change.

## Goal
One login-based web app to run apartments. Owners and managers handle many apartments, each with many tenants. Cleaners and tenants get their own limited view. Everything about an apartment (inspection videos, routine checks, maintenance, chat) lives in that apartment's page.

## Roles and access
| Role | Sees | Can do |
|---|---|---|
| Super admin | Everything, across all owners and apartments | Everything. Set up by hand in the database, never from the app. |
| Owner | All their apartments, units, tenants, people | Everything. Add or remove managers, cleaners and tenants. |
| Manager | Apartments the owner assigns | Inspections, maintenance, chat, tenants. No billing or removing the owner. |
| Cleaner | Only their assigned units and tasks | Tick off tasks, upload before/after photos and videos. |
| Tenant | Only their own unit | Report issues with photos and video, chat, see notices. |

Access is enforced in the database, not only in the screens. Every record belongs to an apartment, and access is checked against who is linked to that apartment.

## Data model
- profiles (login, name, phone)
- properties (an apartment building or house, address, owner)
- units (flats or rooms inside a property)
- memberships (person, property, role). This is how one person can be a tenant in one place and a manager in another.
- tenants (name, contact, unit, lease dates). Owners can add a tenant by name before that person has a login, then send an invite link.
- inspections (unit, date, type, notes, media)
- checklists and checklist_runs (routine checks: repeating templates, due dates, completion)
- maintenance_requests (unit, title, status open/in progress/done, priority, assignee, media, history)
- media (video, photo, file in storage, linked to any record above)
- messages (a chat thread per property, plus a private thread per unit)
- notices (announcements to everyone in a property)
- activity_log (who did what and when)

## Stack (my call)
- React + TypeScript + Vite, built as a phone-friendly installable web app (PWA). Phones matter because cleaners and tenants will upload videos from them.
- Supabase for logins, Postgres with row-level security, file storage for videos, and Realtime for chat. It's the same setup as your games platform, so you only learn one thing.
- Hosting on Cloudflare Pages or GitHub Pages.
- Large videos are compressed on the phone before upload to save storage cost.

## Phases
1. **Foundation:** project, logins, roles, row-level security, properties and units, add tenants by name, invite links. Done when an owner logs in, adds an apartment and a tenant, and a tenant sees only their own unit.
2. **Maintenance:** tenants raise requests with photos or video, managers assign and update, status history.
3. **Inspections and routine checks:** record inspection videos, build checklist templates, schedule recurring checks, show what's overdue.
4. **Chat:** property group chat and per-unit private chat, with photo and video sharing. Realtime.
5. **Cleaner flow:** assigned tasks, before/after media, completion sign-off.
6. **Polish:** dashboard (overdue checks, open issues), notifications by email, search, export a unit's full history as PDF.

Phases 1 to 3 are the usable first release.

## Not in the first version
Rent collection and payments, lease documents with e-signature, accounting, native phone apps. All can be added later.

## Risks
- Video storage and bandwidth cost grows fast, so compress uploads and set size limits.
- Privacy of tenant data and chat: access rules need tests before anything is shared with real users.
- Notifications: chat without push alerts gets ignored, so email first and push later.

## Open questions for you
1. How many apartments and tenants to start with? It affects storage cost and limits.
2. Do tenants log in themselves, or does only the manager use the app at first?
3. Should the cleaner be a person you invite, or a company with several staff?
4. Do you want rent tracking later? It changes how we build the tenant records.

## Next step
Send me the empty repo. I'll start Phase 1 there, in a plan broken into small tasks.

## Update 2026-12-09: roles v2 (agreed with the owner)
- Super admin creates properties, assigns managers, and has an overview of all properties, managers and tenants.
- Manager has full control of their assigned properties (units, tenants, cleaners, other managers, removing people, editing the property) and cannot see other managers' properties.
- Owner is an optional view-only role.
- Self sign-up for property creation is switched off.

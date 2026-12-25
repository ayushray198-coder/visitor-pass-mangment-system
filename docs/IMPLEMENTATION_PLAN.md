# Enterprise SaaS Transformation Plan

Updated: 2026-12-25

## Product baseline

This is an existing React/Vite + Tailwind frontend and Express/Mongoose backend for visitor appointments, passes, QR check-in/out, email, and role-specific dashboards. The repository already uses a modular monolith layout (`routes`, `controllers`, `models`, `services`, `middleware`, `config`). Preserve this working foundation and the slate/indigo/cyan visual identity.

## Current feature inventory

- Authentication: email/password signup, email OTP verification, login, forgot/reset password, JWT middleware.
- Organization: visitor can create one organization; creator is promoted to admin. Organization listing endpoint exists.
- Visitor: organization-scoped visitor creation/listing and detail screens.
- Appointments: visitor request creation, admin/employee listing and approve/reject.
- Passes: approved appointment pass creation, QR data URL, PDF generation, email, pass listing/detail.
- Gate operations: QR/manual check-in/out and check logs.
- Dashboards: visitor, employee, security and admin views; analytics endpoint is limited.
- Infrastructure: Dockerfiles/Compose, Vercel config, Nginx, Cloudinary upload adapter, Brevo email integration.
- [x] Added secret-free backend/frontend `.env.example` templates for local configuration.

## Audit findings and risks

### P0 — before production use
- Backend tenant and role checks are inconsistent; some detail/read operations need complete tenant scoping and permission policy coverage.
- Password reset URL and email sender are partly hardcoded; email service catches errors and can falsely report success to callers.
- No global API error handler, request validation layer, rate limiting, security headers, health/readiness endpoints, or structured audit log.
- Signup OTP storage/attempt limits and account recovery need stronger abuse controls.
- Check-in/out state transitions need atomic/idempotent handling and explicit visit state rules.
- There are no automated backend integration or cross-tenant isolation tests.

### P1 — product integrity
- Organization model lacks branch/building/gate/settings/plan boundaries; current roles are coarse and not permission-based.
- Visitor and appointment concepts overlap; schema relations and lifecycle need a documented migration before new categories/states.
- Pass status does not include revocation, scoped token expiry, or replay policy; QR currently contains the pass code.
- Analytics coverage is small; some dashboard views must be checked against actual API data.
- Search and visitor pagination are not consistently wired through UI/API; reporting exports are utility-level only.
- Notification delivery is synchronous and provider outcomes are not tracked.

### P2 — experience and operations
- Landing page has a small set of sections and no evidence-backed pricing/demo flow, legal pages, SEO/Open Graph metadata, or mobile menu audit.
- Shared design tokens/components are incomplete; page-specific spacing and card sizes vary.
- API URL/environment samples, deployment docs, CI, OpenAPI docs, and backup/restore guidance are missing or incomplete.
- Existing source naming has typos (`appoinments`, `utills`, `servise`); rename only with coordinated import migration.
- Frontend bundle has emitted a >500 KB chunk warning. A later build attempt failed to load the Windows Rolldown native binding; do not treat that as a source regression without a clean environment check.

## Architecture decisions

1. Keep a modular monolith and current MERN/build stack. Do not add Redux, Redis, queues, Socket.IO, billing, or AI until a concrete workflow requires them and configuration exists.
2. Resolve tenant identity from the authenticated user and membership; never trust an arbitrary client tenant ID for authorization.
3. Add new domain boundaries incrementally. Keep controllers thin where useful, but avoid repository/service layers that only forward calls.
4. Treat persistence changes as migrations: document backfills and compatibility before changing existing user data.
5. Provider integrations must fail visibly when unconfigured and must never claim successful delivery without provider confirmation.
6. Preserve existing slate/indigo/cyan palette and move recurring values into CSS design tokens.

## Prioritized implementation roadmap

Legend: `[x]` implemented and checked in this worktree; `[~]` started/partial; `[ ]` not started.

### Phase 1 — Audit and baseline
- [x] Inventory current routes, models, controllers, services, frontend screens, and deployment files.
- [x] Record feature inventory and prioritized risks here.
- [~] Frontend lint/build baseline: lint passes; build passed earlier, later retry failed because Windows Rolldown native binding was unavailable.
- [~] Add a backend test runner and role authorization unit tests; database-backed tenant-isolation fixtures remain open.

### Phase 2 — Design system and architecture
- [~] Compact oversized auth and app cards while retaining the current visual palette.
- [ ] Define reusable color, surface, spacing, type, radius, elevation, status, and motion tokens.
- [ ] Standardize shared buttons, inputs, search/filter, cards, status, empty/error/loading states.
- [ ] Add responsive/accessibility review and reduced-motion support.

### Performance progress
- [~] Route-level React lazy loading with a shared loading status added. Build-size measurement awaits a working local Rolldown native binding.

### Phase 3 — Auth, permissions, tenant foundation
- [~] Use live database role/org in auth middleware; scope pass detail and correct visitor org assignment.
- [~] Prevent assigning users already belonging to another organization; restrict appointment creation to visitors, validate active organizations, and make approval/rejection an atomic pending-only transition.
- [x] Make CORS configurable and parse preview origins by hostname; include the local Docker frontend origin.
- [ ] Define organization membership and permission matrix; enforce policies consistently on every endpoint.
- [~] OTP is SHA-256 hashed at rest, capped at five attempts, atomically claimed once, and removed after expiry; signup/reset password and signup profile fields have server-side validation. Request-level rate limiting remains open.
- [ ] Add safe session lifecycle, request-level rate limits, and audit events.
- [ ] Design organization/branch/gate tenant schema and migration/backfill plan before rollout.

### Phase 4 — Landing and onboarding
- [~] Remove fabricated hero metrics, make primary/secondary hero actions functional, add page/OG metadata, and label feature copy with existing capabilities.
- [~] Add accessible mobile navigation plus workflow, role solutions, security overview, FAQ, and final conversion sections.
- [ ] Upgrade landing navigation, product preview, capabilities, journey, security, industries, FAQ, contact/demo CTA and mobile behavior using real functionality only.
- [ ] Build organization onboarding/settings and organization branding.
- [ ] Add legal routes and accurate SEO/Open Graph metadata.

### Phase 5 — Visitor lifecycle and passes
- [~] Validate future appointment dates and persist check-out pass state.
- [ ] Define visit state machine, cancellation/reschedule/extension and duplicate-submit protections.
- [ ] Add tenant-scoped expiring/revocable pass token and server-side QR verification.
- [ ] Improve PDF branding and pass lifecycle notifications.

### Phase 6 — Role portals
- [ ] Admin real-data dashboards, date/branch filters, reports, activity and useful empty/error states.
- [ ] Host portal and scoped visitor access.
- [ ] Dedicated gate portal, expected/active visitors and audited manual override.
- [ ] Mobile-first visitor self-service without requiring accounts for every one-time visit.

### Phase 7 — Kiosk, contractor, delivery, emergency
- [ ] Implement only after tenant/permissions and lifecycle foundations are stable.
- [ ] Add privacy-safe kiosk reset, contractor/vendor records, parcel flow and occupancy/emergency reports.

### Phase 8 — Notifications, automation, analytics
- [ ] Provider result tracking, retry/idempotency and user preferences.
- [~] Existing analytics endpoint remains limited; current visitor total was corrected to count persisted Visitor records.
- [ ] Add real date-filtered analytics and exports from persisted data.

### Phase 9 — Billing and platform admin
- [ ] Define plans/entitlements and configurable pricing first.
- [ ] Add payment gateway only with business-region/provider configuration and verified webhook design.
- [ ] Add platform admin, subscription state, billing history and audited support access.

### Phase 10 — Integrations and optional AI
- [ ] Document provider interfaces and scopes; no external AI processing by default.

### Phase 11 — Security, performance, testing
- [~] Several auth/tenant/state issues fixed; frontend lint and backend syntax checks passed in current work.
- [x] Add JSON/file size limits, request IDs, generic API 500 responses, health/readiness endpoint, and graceful server shutdown.
- [x] Make Brevo delivery errors visible to callers and load sender identity from environment configuration.
- [ ] Add Helmet, rate limits, structured logs, and database-backed authorization/state tests.
- [ ] Add unit/integration/e2e and cross-tenant/concurrency tests.
- [ ] Measure bundle and runtime; lazy-load routes and split heavy dependencies where justified.

### Phase 12 — Deployment and docs
- [~] Correct Docker ports, pass the Vite API URL at image build, use `npm ci` in images, and wait for backend readiness; env samples are present.
- [ ] Add CI, OpenAPI, database backup/restore and deployment/rollback guides.
- [ ] Final acceptance review; do not claim production-ready until configured systems and critical tests pass.

## Current change notes

- Auth UI cards and other page cards were made more compact; existing color theme was retained.
- Frontend lint passed after prior changes. Build has a large-chunk warning and one retry hit a missing platform-specific Rolldown binding.
- Backend syntax check passed. No DB-backed integration or security test suite exists yet.

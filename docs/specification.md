# Aperture specification

Read this file before changing the product. It is the handoff for the next person or model. Phase status also lives in `docs/implementation-plan.md`. Day-to-day coding rules live in `AGENTS.md`.

## Product

Aperture is a mobile-first web app for one medical-aesthetics clinic to photograph a treatment, compare a later visit with the baseline, and share only the photographs the clinic releases. English interface. Light theme. Figtree is the typeface. The public landing page and signed-in app share white surfaces, blush panels, wine accents, and Figtree typography.

A clinic must never see another clinic's records. A patient must never see another patient's records, unreleased sessions, or a comparison the clinic has not shared.

The working name is Aperture until a brand is chosen.

## Finished through the MVP

Phases 1 through 6 are implemented in this repository:

1. App shell, auth, and the first documentation.
2. Schema, row-level security, seed data, and a role-aware shell.
3. Clinic-scoped patient and treatment charts.
4. Guided facial capture. The camera loads `FACE_STANDARD` from the database. Originals upload straight to a private bucket and stay immutable.
5. Comparison of one baseline photograph and one follow-up of the same angle. Side-by-side view, a keyboard slider, and alignment metadata only. No smoothing, reshaping, or generated pixels.
6. Patient portal. A clinic can invite a patient, release a completed session, and share or revoke a comparison. The patient sees only that released material.
7. Public landing page and clinic home. The landing page explains the workflow and shows an interactive side-by-side, baseline, and follow-up preview. The clinic home offers the patient library, a new capture, and a new chart.
8. Non-destructive photograph editor. Staff open `/patients/{patientId}/photos/{photoId}/edit` from a session, a capture review, or a clinic result. Crop, zoom, pan, rotation, black or white privacy bars, and canvas padding are saved as a new `photo_edit_revisions` row. The original file is unchanged. Flattened JPEG and PNG exports go to the private `photo-derivatives` bucket. Comparisons can use a side-by-side, slider, or stacked layout, with optional synchronized zoom. Patients still cannot read revision JSON.
9. Smart capture guidance. During a draft session the camera can show one framing instruction from on-device face detection plus blur, exposure, and steadiness. A poor frame needs a written reason before it is kept. Scores are stored in `capture_quality_assessments` and do not include landmarks or a copy of the photograph. `NEXT_PUBLIC_SMART_CAPTURE=off` leaves the original checklist. Patients cannot read the scores.
10. Clinic operations. Templates, a patient timeline, a progress release, purpose-specific consent, follow-up reminders, a work queue, a report disclosure, and a team list. Routes are under `/clinic` and the patient chart. Patients still cannot read another clinic.
11. Photography suggestions. Framing, same-angle alignment, setup tips, session completeness, and an opt-in background estimate are suggestions or checks. The professional accepts or rejects them. Originals stay immutable. Setup wording may use OpenRouter free models and falls back to fixed sentences. Photographs are not sent to a language model. `NEXT_PUBLIC_SEGMENTATION=on` is required before the background estimate is offered. Accepted and rejected rows go in `photo_suggestions`. Details are in `MVP5_IMPLEMENTATION_PLAN.md`.
12. Treatment catalog. Clinic-scoped treatment option catalogs with searchable, creatable dropdown components. The `clinic_catalog_options` table stores organization-scoped values for treatment names, categories, procedure types, products, and body areas. The treatment form uses `CatalogCombobox` for inline search and creation. Details are in `docs/MVP7_IMPLEMENTATION_PLAN.md`.

## Hosted prototype

| Item | Value |
| --- | --- |
| App | https://aperture-hcsoft19-gmailcoms-projects.vercel.app |
| Alternate app host | https://aperture-sigma-gilt.vercel.app |
| Release source | `production`; verify the deployed SHA in Vercel |

`https://aperture.vercel.app` belongs to a different product. Do not set `NEXT_PUBLIC_SITE_URL` to it.

The hosted database is separate from this repository. Do not add real patients, and do not copy `supabase/seed.sql` onto a project that will hold real records. The seed password below is for a local `supabase db reset` only.

Vercel environment variables are `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL`. Optional server-only values are `OPENROUTER_API_KEY` and `OPENROUTER_FALLBACK_MODEL`. The site URL is the first app host above. The service-role key is not stored there.

Supabase Auth site URL is that same host. The allow list includes `/auth/callback` and `/auth/callback?next=/reset-password` for both Vercel hosts and for `localhost:3000` and `127.0.0.1:3000`.

Release the merged `production` branch with Vercel target `production`. A push to `production` can build a Preview without updating the public site. Verify that the primary hostname resolves to a `READY` Production deployment with the intended Git SHA, then visually check the home page and sign-in screen. A request to fix the hosted site authorizes that release; otherwise obtain deployment confirmation.

## Not finished

Phase 7 is partly open:

- A full row-level-security test suite.
- Playwright coverage for sign-in, clinic isolation, capture review, and comparison.
- An accessibility pass beyond the rules already in the UI.
- Keep the public deployment aligned with approved `production` releases; verify its alias and commit after publishing.
- A privacy, security, legal, and LGPD review before any commercial or clinical launch. Vercel Hobby is not the clinical hosting plan.

Do not add a separate backend, a mobile app, or a new paid service. Do not put the Supabase service-role key in the repo or in a `NEXT_PUBLIC_` variable.

## Repository

The app git root is this directory. The parent folder `aesthetic_photos` is a different, empty git repository. Run git commands here.

Remote: `https://github.com/hcsoft19/aperture.git`. GitHub's default branch is `main`. `development` and `production` currently contain the later interface work. `main` and `phase-5-comparison` stop at the patient-portal commit; use `production` for approved interface releases. Do not force-push.

Another local Supabase project, shiftshots, uses the default Supabase ports. Leave it running. Aperture uses the offset ports below.

## Stack and layout

- Next.js App Router with Cache Components and partial prefetching. Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API.
- TypeScript strict, Tailwind CSS, shadcn/ui, Lucide, Zod, React Hook Form, Vitest.
- Supabase Auth, Postgres, Storage, and `@supabase/ssr`. The proxy is `src/proxy.ts`. There is no `middleware.ts`.
- Business logic belongs in `src/features` and `src/lib`. `src/components` stays presentational.
- Authorize with `supabase.auth.getClaims()`. Do not authorize from `getSession()` or `user_metadata`.
- Clinic roles come from `organization_members`. Patient links come from `patient_accounts`.
- Read `cookies()` or `headers()` only inside `<Suspense>`. Pages that call `getWorkspace()` wrap the async content in `<Suspense>` because `getClaims()` reads the current time during prerender. `getWorkspace()` calls `connection()` from `next/server`.
- `params` and `searchParams` are Promises.
- Validate every mutation on the server. Show a plain error. Do not render database or auth internals.
- Touch targets stay at least 44px. Body text stays at least 16px. Every control has a visible name.
- Base UI buttons often render `type="button"`. Submit a form with `requestSubmit()` when a click does not submit it.

## Local setup

Node.js 22 or newer is required.

```bash
npm install
cp .env.example .env.local
npx supabase start
```

`.env.local` is gitignored. It holds only the local API URL and the publishable key. Leave the secret key out.

| Service | URL |
| --- | --- |
| App | http://localhost:3000 |
| API | http://127.0.0.1:54421 |
| Database | postgresql://postgres:postgres@127.0.0.1:54422/postgres |
| Studio | http://127.0.0.1:54423 |
| Mailpit | http://127.0.0.1:54424 |

`npx supabase db reset` reapplies migrations and `supabase/seed.sql` on the local database only. Do not apply that seed to a hosted project.

Useful checks: `npm run lint`, `npm test`, and `npx tsc --noEmit`.

## Seed accounts and charts

Both local seed passwords are `local-demo-password`. These accounts are synthetic and are not credentials for the hosted prototype.

| Email | Role |
| --- | --- |
| `ada.clinic@example.com` | Clinic administrator of Maison Lume |
| `rafael.nunes@example.com` | Clinic administrator of Nunes Dental Studio |
| `elena.vale@example.com` | Clinic administrator of Vale Institute |
| `blake.patient@example.com` | Patient linked to Blake Ellison |
| `sofia.almeida@example.com` | Patient linked to Sofia Almeida |
| `clara.vidal@example.com` | Patient linked to Clara Vidal |

Professionals Marina Costa, Lucia Pires, and Mateo Alves sign in with `marina.costa@example.com`, `lucia.pires@example.com`, and `mateo.alves@example.com`.

Stable seed ids:

| Record | Id |
| --- | --- |
| Ada Moreau | `11111111-1111-4111-8111-111111111111` |
| Blake Ellison account | `22222222-2222-4222-8222-222222222222` |
| Maison Lume | `33333333-3333-4333-8333-333333333333` |
| Blake Ellison chart | `44444444-4444-4444-8444-444444444444` |
| Other Clinic | `55555555-5555-4555-8555-555555555555` |
| Quinn Isolated | `66666666-6666-4666-8666-666666666666` |
| Nunes Dental Studio | `d0000000-0000-4000-8000-0000000000d1` |
| Vale Institute | `e0000000-0000-4000-8000-0000000000e1` |

Quinn belongs to Other Clinic and must stay hidden from Maison Lume, Nunes Dental Studio, and Vale Institute. The facial protocol `FACE_STANDARD` version 1 is `10000000-0000-4000-8000-000000000001`, with angles `front`, `left_45`, `right_45`, `left_90`, and `right_90`. Left and right mean the patient's left and right. Dental photographs use `DENTAL_STANDARD`. Public demonstration pages are `/clinics/maison-lume`, `/clinics/nunes-dental`, and `/clinics/vale-institute`. Search indexing is off for those pages.

Local-only records created after the seed, including extra users, sessions, invitations, and Storage objects, disappear on `db reset`. Do not treat those ids as part of the source.

## Local photographs

`local-photos/investor/` holds fictional studio portraits for the seeded before-and-after cases, plus logos and covers. The directory is listed in `.gitignore`. Do not commit it, do not push it, and do not copy the files into `public/` or `supabase/seed.sql`.

Those files are the objects behind the seeded clinical photographs and the public showcase images. A database reset removes the Storage objects. Put them back with `npm run demo:media` after `node scripts/prepare-investor-media.mjs` has written the directory. The photo rows already store the hash, dimensions, and size. Do not bypass immutability in application code. The shortest side must be at least 1000 pixels, the file must be JPEG, PNG, or WebP, and it must be at most 10 MB. Public showcase copies are WebP.

Do not download or store photographs of a real patient. The landing page's committed file `public/demo-portraits.png` is a separate fictional marketing illustration. It is not a clinical photograph and it is not stored in the private bucket.

## Clinical behavior

Capture starts from a treatment. The server creates the session, then the photo row, then the browser uploads the original to `clinical-photos` with upsert disabled. Inserting the session and the photo in one statement fails row-level security because the photo policy cannot yet see the new session. The same pattern applies to any insert whose `SELECT` policy looks the new row up by its new id: `INSERT ... RETURNING` checks that policy before the row is visible. Point the policy at columns already on the new row, such as `organization_id` or `treatment_id`.

A follow-up can show the latest completed baseline of the same treatment and angle as a translucent guide. That guide is a signed URL. It is not saved as a new image. `reference_photo_id` and `overlay_opacity` are metadata.

Consent purpose is exactly `Clinical photography`, recorded before a photograph is accepted when none exists. An incomplete session needs a reason before it can be finished. Draft sessions can be deleted. Cancelled sessions cannot be changed. A completed session can change only `released_to_patient`.

Uploaded photographs cannot be replaced or deleted through the app. Storage delete is allowed only while no `photos` row with that path has `upload_status = uploaded`.

A comparison requires the same angle and the same treatment, a completed baseline, and a completed follow-up. Alignment is `{ x, y, rotation, scale, aligned }`. Saving updates the latest non-revoked row for that pair. The slider is a native range. The follow-up transform is CSS only.

Patient invitations live in `patient_invitations`. The raw token is shown once as `/invite/{token}` and only its SHA-256 hex is stored. It expires in seven days. One open invitation is allowed per patient. `public.accept_patient_invitation` is security invoker and calls the private definer function. It matches `lower(auth.email())` to the invitation and inserts `patient_accounts` when that patient has no account. A patient chart can link to one account. One account can link to more than one chart. Staff membership wins over a patient link when choosing the shell.

Anonymous visitors to `/invite/{token}` are sent to `/login?next=/invite/{token}`. The token must be 64 hex characters. After login, the auth proxy must honor that safe next path.

## Routes

Staff: Home, Patients, Capture, Profile. Patient: Home, Treatments, Profile.

- `/capture` and `/capture/[sessionId]` for guided photography.
- `/patients/[patientId]` for the chart and invitation, with timeline, progress, and consent.
- `/patients/[patientId]/photos/[photoId]/edit` for the non-destructive editor.
- `/patients/[patientId]/treatments/[treatmentId]` for release, comparison, and sharing.
- `/clinic/queue`, `/clinic/templates`, `/clinic/reminders`, `/clinic/reports`, and `/clinic/team`.
- `/treatments` and `/treatments/[treatmentId]` for the patient timeline.
- `/invite/[token]` to accept an invitation.

## Migrations

Apply new SQL with `supabase migration new <name>` and then edit that file. Do not invent a migration timestamp. Current files:

- `supabase/migrations/20261113204512_clinical_foundation.sql`
- `supabase/migrations/20261113211516_patient_chart_visibility.sql`
- `supabase/migrations/20261113212102_capture_session_visibility.sql`
- `supabase/migrations/20261113220000_restrict_patient_sessions.sql`
- `supabase/migrations/20261113221359_patient_portal.sql`
- `supabase/migrations/20261114123328_photo_edit_revisions.sql`
- `supabase/migrations/20261114131207_capture_quality_assessments.sql`
- `supabase/migrations/20261114133702_clinic_operations.sql`
- `supabase/migrations/20261114150000_photo_suggestions.sql`

After a schema change, regenerate `src/types/database.ts` with `npx supabase gen types typescript --local --schema public`.

Security-definer helpers use an empty `search_path`. `pgcrypto` is in the `extensions` schema. A Node SHA-256 hex digest of a UTF-8 string matches `encode(extensions.digest(convert_to(text, 'UTF8'), 'sha256'), 'hex')`.

## How to continue

The prototype host already exists. Continue with the open Phase 7 checks, or deploy the `production` branch only after confirmation. Preserve clinic isolation, immutable originals, and the rule that patients see released sessions and unrevoked shared comparisons only. Keep new clinical demonstration images in `local-photos/` and out of git. Leave the hosted project free of real patient data.

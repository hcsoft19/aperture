# Aperture

Mobile-first web app for medical aesthetic clinics to document treatment photographs, compare them over time, and share selected progress with patients.

This repository includes clinic charts, guided facial photography, a non-destructive editor, clinic operations, and photography suggestions. A prototype is hosted for demonstration. It is not a clinical system. Coding rules for every assistant are in `AGENTS.md`.

## Requirements

- Node.js 22 or newer (the current Supabase and test packages declare that engine)
- npm

## Setup

```bash
npm install
cp .env.example .env.local
```

Fill `.env.local` from your own Supabase project. Do not commit that file, and do not put the service-role key anywhere in this app.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase project

1. Create a free project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. In Project Settings → API Keys, copy the project URL and the publishable key into `.env.local`.
3. In Authentication → URL configuration, set the site URL to `http://localhost:3000`.
4. Add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/callback?next=/reset-password`
5. Enable the Email provider. Email confirmation can stay on. The app handles both a confirmed session and a "check your email" response.

The app will still open without these values. Sign-in shows a configuration message, and workspace routes send you back to sign-in.

Hosted projects also need the SQL in `supabase/migrations` applied with the Supabase CLI (`supabase db push`). Do not apply `supabase/seed.sql` to a project that will hold real patients. It is for the local database reset only.

## Local database

Docker is required. This project uses offset ports so it can run beside another local Supabase project:

| Service | URL |
| --- | --- |
| API | http://127.0.0.1:54421 |
| Database | postgresql://postgres:postgres@127.0.0.1:54422/postgres |
| Studio | http://127.0.0.1:54423 |
| Mailpit | http://127.0.0.1:54424 |

```bash
npx supabase start
npx supabase db reset
```

Point `.env.local` at `http://127.0.0.1:54421` and the local publishable key from `npx supabase status`. Leave the secret key out of the file.

The reset loads three fictional clinics. Every password is `local-demo-password`:

- `ada.clinic@example.com` — Dr. Ada Moreau, administrator of Maison Lume (facial aesthetics)
- `rafael.nunes@example.com` — Dr. Rafael Nunes, administrator of Nunes Dental Studio
- `elena.vale@example.com` — Dr. Elena Vale, administrator of Vale Institute (aesthetic surgery)
- `blake.patient@example.com` — patient portal for Blake Ellison at Maison Lume

Public pages, after the media load below: `/clinics/maison-lume`, `/clinics/nunes-dental`, and `/clinics/vale-institute`. Other Clinic and Quinn Isolated stay outside those workspaces.

That password is for the local database only. Do not reuse it on a hosted project, and do not reuse these accounts or this seed with real patients.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development |
| `npm run lint` | ESLint |
| `npm test` | Unit and component tests |
| `npm run build` | Production build |

## Hosted prototype

The public app is [https://aperture-hcsoft19-gmailcoms-projects.vercel.app](https://aperture-hcsoft19-gmailcoms-projects.vercel.app). The same deployment also answers at `https://aperture-sigma-gilt.vercel.app`. `https://aperture.vercel.app` is a different product and is not this app.

The release source is `production`. The approved home page, authentication screens, and clinic workspace share white surfaces, blush panels, wine accents, and Figtree typography. A Git push can create a Preview deployment without updating the public host: publish the merged commit with Vercel target `production` and verify the primary URL after the deployment is `READY`. Never treat a successful push or a ready Preview as proof that the public site changed.

The hosted prototype is a separate Supabase project. Its address, publishable key, and any server key stay in that project's settings and in Vercel, not in this repository. Do not apply `supabase/seed.sql` there, and do not add real patients. Vercel should have the public URL, the publishable key, and `NEXT_PUBLIC_SITE_URL` only. `OPENROUTER_API_KEY` is optional and server-only. The service-role key must not be added.

Auth site URL is the Vercel hostname above. Redirects include `/auth/callback` and `/auth/callback?next=/reset-password` for that host, the alternate Vercel host, and local development.

## Local demonstration photographs

`local-photos/investor/` holds fictional studio portraits, logos, and covers for the three demonstration clinics. The directory is gitignored. Do not commit or push those files, and do not treat them as patient records. Prepare them with `node scripts/prepare-investor-media.mjs` when the source portraits are on this machine, then after every database reset run `npm run demo:media`. A reset does not put the files back into Storage.

## Clinical data

Do not upload real patient photographs or other health information to this prototype. Before any clinical deployment, review privacy, security, hosting, and LGPD obligations. Vercel Hobby is for personal, non-commercial use and is not the production plan.

## Next step

Photography suggestions are described in `MVP5_IMPLEMENTATION_PLAN.md`. The remaining work is the automated browser suite, a fuller access-control test pass, and a privacy review before any real clinical use. Read `docs/specification.md` and `AGENTS.md` before continuing. Do not deploy a newer branch, or put real patient photographs on the hosted project, without confirmation.

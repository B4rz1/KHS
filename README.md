# KHS: Kurdistan Health System

The national health app for the Kurdistan Region of Iraq. It has a **patient app** and a **clinician app**, both available in English, Sorani (کوردی), Kurmanji (Kurdî) and Arabic (العربية), plus the API behind them.

> **Demo data only.** This deployment uses made-up people and records. Do not put real patient data on it until the Ministry has agreed to hosting, security and data-protection arrangements (see `docs/KHS-handoff.md`).

## What is in this repository

```
apps/
  api/      NestJS + Prisma + PostgreSQL. Also serves the web build of the app.
  mobile/   Expo (React Native) app: iOS, Android and web. Patient and clinician apps.
packages/
  shared/   Design tokens, constants and shared types.
  i18n/     The four languages: UI text, translated content, digits, dates, RTL.
docs/       Product handoff (decisions, screens, what was rejected) and reference images.
design-source/  The original HTML design canvases.
Dockerfile, railway.json   How Railway builds and runs it.
```

All work happens on the single `main` branch. Railway deploys every push to `main`.

## Deploying on Railway

The project runs as **one service** (the API, which also serves the web app) plus a **PostgreSQL** database.

1. In your Railway project, click **New → GitHub Repo** and choose this repository on branch `main`. Railway finds the `Dockerfile` and `railway.json` automatically.
2. Click **New → Database → PostgreSQL**.
3. Open the app service, go to **Variables**, and add:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (a reference to the database) |
   | `JWT_SECRET` | a long random string |
   | `JWT_REFRESH_SECRET` | a different long random string |
   | `DEMO_MODE` | `true` |

   For the random strings you can use Railway's "Generate" button, or run `openssl rand -hex 32`.
4. Under **Settings → Networking**, click **Generate Domain**. That URL is your app.
5. Each start applies database migrations, adds the demo data if it is not there yet, and starts the server. The health check is `/api/health`.

API documentation (Swagger) is at `/api/docs` on the same domain.

## Demo sign-in (DEMO_MODE=true)

| App | Sign in with | Code / password |
|---|---|---|
| Patient (Barz Luqman) | National ID `1979 4832 0177 65` or phone `0750 000 0001` | SMS code `123456` |
| Clinician (Dr Barz Luqman, Ronaki Health Centre) | Licence `KRG-MD-20417` | Password `khs-demo`, authenticator `123456` |

Other demo clinicians (same password and code): Dr Hemin Karim `KRG-MD-10233`, Dr Rebaz Omer `KRG-MD-11872` (cardiology, Kani Private Hospital), Nurse Shilan Aziz `KRG-RN-30551`.

In demo mode SMS codes are fixed, payments are mocked (no card is ever charged and no card number is ever entered), and SOS shows the ambulance screens without dispatching anything.

## Running locally

Needs Node 22 and PostgreSQL 16.

```bash
npm install
cp apps/api/.env.example apps/api/.env      # set DATABASE_URL
npm run build:packages
npm run db:migrate -w @khs/api              # or: cd apps/api && npx prisma migrate dev
npm run build:api && npm run db:seed

npm run dev:api        # API on http://localhost:3000
npm run dev:mobile     # Expo: press w for web, or scan the QR code with Expo Go
```

For a phone on the same network, set `EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000` in `apps/mobile/.env`.

### Checks

```bash
npm run typecheck      # all workspaces
npm test               # unit tests + translation completeness check
npm run build          # packages, API and web build
```

GitHub Actions runs these on every push to `main` (`.github/workflows/ci.yml`).

## Adding to the app

- **Text on screen:** add a key to `packages/i18n/src/locales/en.json` and the same key to `ckb.json`, `kmr.json` and `ar.json`. `npm test -w @khs/i18n` fails if a language is missing a key. Use `t('section.key')` in the app.
- **Data text** (hospital names, medicines, record entries) is translated with `tc()` from `packages/i18n/src/content.json`.
- **Database changes:** edit `apps/api/prisma/schema.prisma`, then `cd apps/api && npx prisma migrate dev --name <what-changed>`. Commit the new folder in `prisma/migrations`; Railway applies it on the next deploy.
- **New API area:** add a Nest module in `apps/api/src/<area>/` and register it in `app.module.ts`. Every route needs sign-in unless marked `@Public()`. Use `@PatientOnly()` / `@ClinicianOnly()` and record reads of health data with the audit service.
- **New screen:** add a file under `apps/mobile/src/app/` (Expo Router: the file path is the URL).

## Translations need review

Sorani, Kurmanji and Arabic text was produced from the designs and by machine. A native speaker should review all of it before real use, especially medical wording.

## Rules from the product decisions

- Accounts and health records are permanent. There is no "close my account".
- Patients message hospitals, clinics and pharmacies, not individual doctors.
- KHS never stores full card numbers. Card entry happens on the payment provider's page.
- Scan images come only from the KHS PACS, never from the web.
- Clinicians need a care relationship to open a record. Emergency access needs a reason, lasts 24 hours and is shown to the patient.

The full list, including things that were tried and rejected, is in `docs/KHS-handoff.md`.

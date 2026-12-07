# Paint Estimator

Mobile-first paint estimate calculator built with Next.js (App Router), TypeScript, Tailwind CSS and MongoDB Atlas. Build surfaces with multiple paint layers, see litres / cans / PHP cost update live, save a frozen snapshot, share it, and print it to PDF. Admins can edit every part of the formula.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4
- MongoDB Atlas M0 via the official `mongodb` driver (client cached on `globalThis`)
- `bcryptjs` (password hashing), `jose` (8-hour signed session JWT), `zod` (validation), `nanoid` (share IDs)
- Vitest for pure calculation tests

No paid services are required.

## Quick start (local)

1. Create a free MongoDB Atlas **M0** cluster and a database user. In **Network Access**, allow your current IP (or `0.0.0.0/0` while testing).
2. Copy `.env.example` to `.env.local` and fill in the values. Generate the secret with `openssl rand -base64 32`.
3. Install and seed the first admin:

   ```bash
   npm install
   npm run seed:admin
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000> for the calculator and <http://localhost:3000/admin> for the admin area.

5. To test on a phone on the same Wi-Fi: `npm run dev -- -H 0.0.0.0`, then visit `http://<your-LAN-IP>:3000`.

On first database access, indexes, settings and the four default paint types are created automatically. Default can prices are **placeholders** — replace them in `/admin/settings`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Calculation unit tests |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run seed:admin` | Create/update the first admin from `ADMIN_USERNAME` / `ADMIN_PASSWORD` |
| `npm run seed:defaults` | Seed defaults if missing; `--force` restores factory defaults |

## How the calculation works

- **Area**: enter it directly, or use length × height (walls) / length × width (ceilings and floors), minus doors and windows. Net area is clamped at 0 and a warning is shown if openings exceed gross area.
- **Layers**: each surface has 1–10 layers with a paint type and 1–10 coats. Litres = net area × coats × rate (L/sqm).
- **Wastage**: applied once per paint type to its total (default 10%).
- **Cans**: a bounded DP solver finds the lowest-cost combination of can sizes that covers the litres to prepare. Ties are broken by fewer cans, then less excess. Sizes without a price are excluded and flagged.
- **Defaults**: interior 0.10, exterior 0.125, primer 0.10, enamel 0.08 L/sqm per coat; can sizes 4 L and 16 L.
- Sample: 100 sqm × 1 coat × 0.10 L/sqm = 10 L; with 10% wastage = 11 L.

> Actual consumption depends on the paint brand, surface porosity, texture, and application method. Estimates assume a reasonably prepared surface.

## Saving, sharing and printing

Saving validates the payload, **recalculates on the server** with the current config, and stores a full snapshot (inputs, rates, wastage, can sizes, prices, results) under a `nanoid(12)` ID. `/estimate/[id]` is read-only, `noindex`, and unaffected by later admin edits. The **Duplicate to new estimate** button loads the snapshot into a new local draft. **Print / Save as PDF** uses `window.print()` with an A4/Letter-friendly print stylesheet.

Drafts are stored in `localStorage` (storage access is wrapped in `try/catch`). The save endpoint is rate-limited (10 saves/minute/IP) and caps payload size and the number of surfaces, layers and openings.

## Admin

- Log in at `/admin/login`. The cookie is `httpOnly`, `secure` in production, `sameSite=lax`, signed with `AUTH_SECRET`, and expires after 8 hours. `/admin/*` and `/api/admin/*` are guarded by `proxy.ts` (the Next.js 16 middleware convention) **and** verified again inside every admin API handler.
- There is no sign-up. Seed the first admin with `npm run seed:admin`; logged-in admins can add others and change their own password. Repeated failed logins are delayed and then locked out.
- **Formula settings**: edit paint types (add, rename, delete, reorder, enable/disable), rates, notes, prices per can size, wastage, and can sizes; preview a test calculation with unsaved values; reset to defaults. Unsaved changes are flagged. `updatedAt` and `updatedBy` are shown.
- **Saved estimates**: search, paginate, open and delete.

## Environment variables (`.env.local`)

```dotenv
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/paint-estimator?retryWrites=true&w=majority
MONGODB_DB=paint-estimator
AUTH_SECRET=<long random string>
ADMIN_USERNAME=<first admin username>
ADMIN_PASSWORD=<first admin password>
```

Never commit `.env.local`. Only `NEXT_PUBLIC_*` values would be visible to the browser; none are used here — secrets stay server-side.

## Deploy to Vercel (free Hobby plan)

1. Push the project to GitHub and import it into Vercel.
2. In Atlas **Network Access**, allow `0.0.0.0/0` (Vercel serverless functions do not have fixed IPs).
3. Add the same environment variables in **Project Settings → Environment Variables**.
4. Deploy, then seed the first admin once against the production database. Locally, set `MONGODB_URI` (and the other variables) to the production values and run `npm run seed:admin` — or run that command from a trusted environment with the production env loaded.
5. Smoke-test: log in, change a setting, save an estimate, open the share link, duplicate it, and print to PDF on a phone.

## Project structure

```text
app/(public)/page.tsx          calculator
app/estimate/[id]/page.tsx     read-only shared estimate
app/admin/...                  login + protected settings, estimates, account
app/api/...                    config, estimates, admin APIs
components/                    calculator, results, save sheet, admin UI, field primitives
lib/calc.ts                    pure calculation engine (client + server)
lib/db.ts, config.ts           MongoDB client, seeding, settings repository
lib/auth.ts, rate-limit.ts     JWT auth, login throttling, request limits
lib/validators.ts, format.ts   zod schemas and PHP/date formatting
scripts/                       admin and defaults seed scripts
tests/calc.test.ts             Vitest calculation tests
proxy.ts                       Next.js middleware (admin guard)
```

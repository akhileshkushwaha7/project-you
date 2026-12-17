# Project You

> **your greatest project** — I deserve to enjoy the life I am building

A calm, dark, premium personal life planner. It is mobile-first, opens into a dashboard on desktop, works offline, and syncs across devices with Supabase. You can also install it as a PWA on your phone's home screen.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · Zustand (local-first store) · Supabase (Auth + Postgres + Realtime) · date-fns · lucide-react

---

## Features

| Screen | What's there |
|---|---|
| **Today** | Big date header ("17 December, Thursday"), motivational line, at-a-glance rings (tasks / habits / energy), tasks grouped **Morning / Afternoon / Evening**, energy tracker ("How much is in you today?") with a slider, a message for each level and a 7-day history, today's habits checklist with streaks, goals snapshot, and a week strip |
| **Calendar** | Month view with dots for tasks, events, habits completed and notes. Counts and a habit-progress bar on desktop. Tap a day to see or add its tasks, toggle habits, and add notes |
| **Goals** | Yearly goals grouped by Health & Fitness, Travel, Career, Money and Personal. Each has a progress bar, current and target values, deadline, days left, sub-tasks, and linked notes and tasks |
| **Habits** | Weekly tracker grid (tap to check off any past day), current and best streak, 30-day completion %, a 12-week heatmap, and add / edit / archive / restore |
| **Notes** | Notes linked to a date, goal or task. Full-text search with highlighting, filters, and pinning |
| **Settings** | File sync between devices (no account), optional cloud sync, category editor (names and colors), reset progress / starter plan / start fresh, install instructions |

**Tasks:** add, edit, delete, complete, and reschedule (Today, +1 day, Next week, or any date). Each task has a category, free-text tags (with automatic colors), priority, an optional time (which sets the part of the day automatically), notes, a linked goal, and an "event" flag.
**Recurring tasks:** daily, weekdays, weekly and monthly. Each occurrence is completed separately. Rescheduling one occurrence moves only that occurrence.
**Recurring habits:** every day, or specific weekdays (for example, Gym Mon–Fri).
**Progress updates automatically:**
- "Habit" goals count your check-ins of the linked habit from the goal's start year up to its deadline (for example, *Gym 150 times*).
- "Sub-task" goals are driven by completed steps.
- "Number" goals get +1 when you complete a linked one-off task, and you can also step them with − and + buttons.

Vitamins and the calorie target are habits in the Health category, as the brief allowed.

---

## Quick start (local only, no account needed)

```bash
npm install
npm run dev
```

Open http://localhost:3000. On first open the app sets up a **starter plan**: your categories, the default habits (Gym, Stretch, Meditate, Learn & Build, Wake & Sleep, savings, No-spend day, Vitamins, calorie target) and example goals, all at zero, with no streaks, tasks or notes. Everything is saved in `localStorage`.

**Settings** has three resets:
- **Reset progress** clears streaks, check-ins, energy and completions, and keeps your habits, goals, tasks and notes.
- **Reset to starter plan** replaces everything with the default plan at zero.
- **Start fresh** empties the app completely.

---

## Sync between devices without an account (file sync)

**Settings → Sync between devices** keeps your phone and laptop matched with no cloud service:

1. On the device with your latest changes, tap **Send**. On a phone this opens the share sheet (AirDrop, Messages, Mail, Drive…); on a laptop it downloads a file.
2. On the other device, tap **Receive** and pick that file.
3. If you changed things on both devices, send the other way too.

Receiving **merges** instead of overwriting: for each item (task, habit check-in, goal, note…), the newer edit wins, and deletions carry over. The card shows what changed ("2 new, 1 updated") and when each device last sent and received. Each file you send is also a full backup.

The starter plan uses fixed IDs (`habit-gym`, `goal-gym-150-times`…), so every device creates the *same* starter items and file sync matches them up instead of duplicating them.

## Enable login + cloud sync (Supabase)

1. **Create a project** at https://supabase.com (the free tier is fine).
2. **Create the database:** open *SQL Editor*, paste in [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. The script can be run again safely. It creates the 7 tables, row-level security (each user sees only their own rows), triggers, and the realtime publication.
3. **Add your keys:** copy `.env.example` to `.env.local` and fill in the values from *Project Settings → API*:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
4. **Set up auth URLs:** in *Authentication → URL Configuration*, set **Site URL** to your deployed URL (or `http://localhost:3000`). Add the same URL to **Redirect URLs**.
5. **Email login:** this works out of the box with magic links or a password. The first password sign-in creates your account.
6. **Google login (optional):**
   - In Google Cloud Console, go to *APIs & Services → Credentials → Create OAuth client ID* and choose *Web application*.
   - Under Authorized redirect URI, add `https://<your-project>.supabase.co/auth/v1/callback`.
   - In Supabase, go to *Authentication → Providers → Google*, turn it on, and paste in the client ID and secret.
7. Restart `npm run dev` and sign in from **Settings** or the cloud icon.

**What happens on your first sign-in:**
- If your cloud account is empty, everything on the device (including the starter plan) is uploaded.
- If the cloud already has data and you haven't edited anything on this device, the cloud data replaces the local starter plan. This happens when you sign in on a second device.
- If you had edited data locally while signed out, the local and cloud data are merged.

### Optional: seed an account directly in SQL
[`supabase/seed.sql`](supabase/seed.sql) defines `seed_project_you(uid)`. Run the file, then:
```sql
select public.seed_project_you('<user uuid from Authentication → Users>');
```
It creates the starter plan at zero. **Warning:** this function first deletes all existing data for that user.

---

## How sync works (local-first)

```
 UI ──▶ Zustand store ──▶ localStorage            (instant, offline)
              │  marks "collection:id" dirty
              ▼
        sync engine  ──push──▶ Supabase (upsert on user_id,id)
                     ◀─pull── rows where server_updated_at > lastPulledAt
                     ◀─realtime postgres_changes → debounced pull
```

- **Writes** always go to the local store first, so the UI never waits on the network.
- **Push:** changed records are upserted about 1.5 s after an edit. A record that is edited again during a push stays marked for the next push.
- **Pull** is incremental. It uses `server_updated_at`, which a database trigger sets, so device clock skew can't make it miss rows.
- **Conflicts** are resolved last-write-wins on the client `updated_at`.
- **Deletes** are tombstones (`deleted = true`), so a deletion reaches every device.
- **Sync triggers:** after local edits, on realtime events from your other devices, when the app regains focus, when the network comes back online, and every 60 s.

---

## Install on your phone (PWA)

Deploy the app (for example, to Vercel, below), then:
- **iPhone:** open it in Safari → Share → **Add to Home Screen**
- **Android:** open it in Chrome → ⋮ → **Install app**

The service worker (`public/sw.js`) caches the app shell, so the app opens offline. Your data is already on the device. The service worker is registered only in production builds.

## Deploy (Vercel)

```bash
npm i -g vercel
```
```bash
vercel
```
Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under *Project → Settings → Environment Variables*. Then add the Vercel URL to the Supabase Site URL and Redirect URLs. Any host that can run `next build && next start` also works.

---

## Project structure

```
src/
  app/                    # routes (all client-rendered, statically prerendered)
    page.tsx              # Today dashboard
    calendar/ goals/ habits/ notes/ settings/ login/
    layout.tsx            # fonts, PWA metadata, providers
    globals.css
  components/
    AppShell.tsx          # sidebar (desktop) + bottom nav & FAB (mobile)
    AuthProvider.tsx      # Supabase session → starts sync engine
    SyncBadge.tsx
    ui/                   # Card, Checkbox, Ring, ProgressBar, Sheet, Chip, Segmented…
    tasks/                # TaskItem, TaskGroups, TaskEditor
    today/                # EnergyCard, HabitChecklist, GoalsSnapshot, WeekStrip
    goals/  habits/  notes/
  lib/
    types.ts              # domain model
    store.ts              # Zustand store (persisted, dirty-tracking, actions)
    selectors.ts          # streaks, rates, goal progress, energy messages
    dates.ts              # recurrence rules, date helpers
    seed.ts               # starter plan (categories, habits, goals at zero)
    sync.ts               # Supabase push/pull/realtime engine
    supabase.ts           # client (null when not configured → local-only mode)
    ui.ts                 # editor sheet state
supabase/
  schema.sql              # tables, RLS, triggers, realtime
  seed.sql                # optional SQL seed function
public/
  manifest.webmanifest  sw.js  icons/
scripts/generate-icons.mjs  # re-render PNG icons from icons/icon.svg (needs playwright)
```

## Scripts

| Command | |
|---|---|
| `npm run dev` | Dev server |
| `npm run build && npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run icons` | Regenerate PWA PNG icons from `public/icons/icon.svg` |

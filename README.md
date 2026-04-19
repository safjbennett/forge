# Forge — Personal Strength Training Journal

A private, offline-capable PWA for tracking strength training, body metrics, and chatting with an AI coach. Built specifically for your training needs. All data stays on your phone.

**v2.0** adds: rest timer with beep + vibration, training split planner, volume-by-muscle heatmap with body silhouette, recipe vault from the coach's suggestions, and optional serverless proxy that keeps your API key off your device.

## What's inside

- **Today** — daily greeting, today's planned session (if you use the split planner), quick stats, template quick-starts, recent activity
- **Log** — start a workout (from a template or freestyle), log sets with weight / reps / RPE. Rest timer pops up at the top after each set with countdown, progress ring, ±30s button, beep and vibration when done. Exercise cards auto-show your last session's numbers for progressive overload
- **Coach** — chat with Claude (Anthropic's AI). Upload images of Zones screenshots, scale readings, body comp scans, progress photos, form checks, food photos. The coach sees your profile, recent training, PRs, metrics, training split, and your notes on every message. Tap **＋ Save as recipe** under any reply to file it in your recipe vault
- **Progress** — three sub-tabs:
  - **Body** — weight and body fat charts with 7-day deltas, measurement history
  - **Lifts** — PRs and e1RM progression for your five key lifts (bench, squat, deadlift, OHP, row)
  - **Volume** — training volume by muscle group over the last 7 / 14 / 30 days, with a body silhouette (front + back) heatmap showing what's been hit hard and what's been neglected
- **Library** — two sub-tabs:
  - **Exercises** — 40 curated gym exercises with form tips and YouTube form-demo links
  - **Recipes** — your saved high-protein recipes with macro estimates, rename/delete, search

## Settings highlights

- **Profile** — name, weight, height, body fat %, goal, training days, plus a **Notes for the coach** field where you tell it about injuries or constraints ("lower back issue — avoid heavy squats and conventional deadlifts"). The coach sees these notes on every message
- **Training Split** — toggle on to enable. Pick a preset (PPL×2, PPL + Rest, Upper/Lower×2, Hybrid, Full Body×3) or set each day manually. Today's plan shows up on the Today screen; the coach knows it too
- **Rest Timer** — auto-start, beep, vibrate toggles. Default durations for compound / isolation / core exercises (180s / 90s / 60s by default)
- **AI Coach** — Anthropic API key with show/hide, model picker (Sonnet 4.6 default, Opus 4.7 for best, Haiku 4.5 for cheaper), and the **Use server proxy** toggle if you've set up the serverless function
- **Data** — JSON backup export, erase-all nuclear option

---

## Deployment — step by step (≈10 minutes)

Same pattern as TMC Atlas: GitHub holds the code, Vercel hosts it live, iPhone adds it to your home screen.

### 1. Create a GitHub repo

1. Go to [github.com](https://github.com) → click **New repository**
2. Repository name: `forge` (or whatever you like)
3. Leave it **Private**
4. Don't tick "Add a README" — we have one already
5. Click **Create repository**

### 2. Upload the files

1. On the new empty repo page, click the link **uploading an existing file**
2. Open the unzipped `forge` folder — select **everything inside** (open it and select all contents): `src/`, `public/`, `api/`, `package.json`, `vite.config.js`, `index.html`, `README.md`, `.gitignore`
3. Drag them into the GitHub upload zone
4. Scroll down, click **Commit changes**

### 3. Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) → sign in with GitHub (first time) and authorize it
2. On the dashboard click **Add New** → **Project**
3. Find your `forge` repo → click **Import**
4. Vercel will auto-detect Vite. Just click **Deploy**
5. Wait ~60 seconds. You'll get a URL like `forge-abc123.vercel.app`

### 4. Get your Anthropic API key

The AI coach needs this key. Without it, everything else still works — only the coach screen requires it.

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up (they give you $5 free credit)
3. Click your profile → **API Keys** → **Create Key**
4. Name it "Forge" → copy the key (starts with `sk-ant-...`)
5. **Save it somewhere safe** — they only show it once

Typical personal-use cost: $2–10/month depending on how much you chat. Claude Sonnet 4.6 (the default) is the sweet spot. You can switch to Haiku in settings for about 5× cheaper if costs concern you, or Opus 4.7 for best-quality coaching.

### 5. Install on your iPhone

1. Open your Vercel URL in **Safari** (not Chrome — iOS only lets Safari install PWAs)
2. Tap the **Share** icon (square with up arrow at the bottom)
3. Scroll down → **Add to Home Screen**
4. Name it "Forge" → tap **Add**
5. Open from your home screen — it runs like a native app, no Safari chrome

First launch: tap the gear icon → fill in your profile (name, weight, height, goal, training days, and the **notes field** — put anything important there like injuries or preferences) and paste your API key. Save. You're ready.

### 6. Install on desktop (optional)

Open the URL in Chrome or Edge on Mac/PC. Look for the install icon in the address bar → **Install**. Runs in its own window.

---

## Optional: Serverless API proxy

By default the app calls Anthropic's API directly from your browser using the key you paste in Settings. If you'd rather keep the key completely off your device, deploy the included serverless function and use env vars instead.

1. After your initial deploy, open **Vercel Dashboard → your project → Settings → Environment Variables**
2. Add a new variable:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** your `sk-ant-...` key
   - Apply to all environments (Production, Preview, Development)
3. Go to **Deployments** → click the latest → **Redeploy** (ensures env vars take effect)
4. In the app's Settings, toggle **Use server proxy** on

Now the coach talks to `/api/claude` (your serverless function), which reads the key from the env and forwards the request to Anthropic. The API key never touches your phone.

The function code is in `/api/claude.js` — Vercel auto-detects and deploys it.

---

## Updating the app later

Same pattern as TMC Atlas — use the **same repo forever**, never create a new one.

1. Edit any file directly on GitHub (click the file → pencil icon → make changes → commit), or drag-and-drop a new version over the existing file
2. Vercel auto-detects the change and redeploys in ~60 seconds
3. Your installed app (iPhone home screen / desktop) pulls the update automatically next time you open it

---

## How the data works

Everything is stored in your phone's local browser storage:
- Profile, workouts, measurements, chat history, recipes, settings, current workout in progress
- Nothing syncs to any server except when you chat with the coach
- Use Settings → **Export backup** to save a JSON file you can keep safe
- Use Settings → **Erase all data** to wipe everything

Your API key is either on your device (local mode) or in Vercel env vars (proxy mode), never in both. Your workout data is always only on your device.

## Works offline

Log workouts, view history, check PRs, browse the exercise library, view your saved recipes, use the rest timer — all work with zero internet. Only the Coach tab needs the internet (to reach Claude).

When you're offline, you'll see an "Offline" pill in the corner and the Coach input is disabled. Come back online and it wakes up again.

---

## Ideas for v3

- Training cycle support — periodisation (base → build → peak blocks with rep scheme changes)
- Comparative analytics — this month vs last month volume and tonnage
- Workout review summaries — the coach writes a brief after each session
- Multi-device sync — same data on phone and laptop (needs a small backend)
- Cardio / endurance logging — integrate Zones more directly if you want
- Calendar view — see your training year at a glance

Tell me which direction matters and I'll build it.

---

**Quick start cheat sheet:**
1. GitHub → new repo `forge`, drop files in
2. Vercel → import repo, deploy
3. `console.anthropic.com` → get API key
4. Open Vercel URL in Safari → Share → Add to Home Screen
5. Gear icon → profile (including notes) + API key + training split → Save
6. Start training

**Optional proxy upgrade:**
7. Vercel project settings → env vars → add `ANTHROPIC_API_KEY`
8. Redeploy
9. App settings → toggle "Use server proxy"

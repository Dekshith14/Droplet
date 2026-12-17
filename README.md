<div align="center">
  <img src="public/logo.svg" alt="Droplet Logo" width="112" height="112" />

  <h1>Droplet</h1>

  <p>
    <strong>Work performance intelligence across Web and Android.</strong><br />
    Capture daily wins by voice or text and turn them into structured evidence, consistency streaks, weekly recaps, behaviour patterns, and review-ready exports.
  </p>

  <p>
    <img alt="Version" src="https://img.shields.io/badge/release-v1.4.0-ea580c?style=flat-square" />
    <img alt="Web" src="https://img.shields.io/badge/web-TanStack%20Start%20%2B%20React%2019-ea580c?style=flat-square" />
    <img alt="Mobile" src="https://img.shields.io/badge/android-Expo%20%2B%20React%20Native-ff9100?style=flat-square" />
    <img alt="Backend" src="https://img.shields.io/badge/backend-Supabase%20%2B%20Groq-1c1917?style=flat-square" />
  </p>

  <p>
    <a href="#product-demo">Demo Video</a> ·
    <a href="#features">Features</a> ·
    <a href="#brand-palette">Brand</a> ·
    <a href="#project-structure">Structure</a> ·
    <a href="#getting-started">Getting Started</a> ·
    <a href="#releases">Releases</a>
  </p>
</div>

---

## Overview

Performance reviews and 1:1s shouldn't rely on memory. **Droplet** lets you log a short note or voice memo in seconds, structures it into clear accomplishments and impact, maps it against your core behaviours, and builds review-ready documents whenever you need them.

Both the **Web app** and the **Android app** sync seamlessly with the same **Supabase** backend and **Groq** AI edge functions.

---

## Product Demo

<div align="center">
  <video src="./public/downloads/droplet-promo.mp4" controls muted playsinline width="100%"></video>
  <p>
    <a href="./public/downloads/droplet-promo.mp4">
      <img alt="Watch Product Demo" src="https://img.shields.io/badge/Watch%20Product%20Demo%20(1080p%2060fps)-ea580c?style=for-the-badge" />
    </a>
  </p>
  <sub>42-second walkthrough — Home Widget, Voice Capture, Multi-Stage Goal Reminders, Consistency Heatmap & Streak Freeze, Behaviour Radar, and 1-Click Slack / Email / PDF Exports.</sub>
</div>

---

## Features

| Area | Capabilities |
| --- | --- |
| **Daily Capture & Home Widget** | Record voice notes with Whisper transcription (`expo-av` + Groq) or write quick entries, plus a native **Android Home Screen Widget** showing live streaks, 7-day heatmap squares, and 1-tap `Mic` / `+` shortcuts. |
| **Consistency Graph & Streak Freeze** | GitHub-style consistency heatmap tracking daily goals, entries, or both across Web and Android, complete with **Goal Streak Freeze / Recovery** (2 grace days per month). |
| **Personalized Goal Reminders** | Schedule daily goal reminders on Android (`expo-notifications`) and Web with multi-stage alerts firing **10m, 5m, 2m, 1m before**, and at goal start time. |
| **Entry Analysis** | Dedicated entry detail view with AI-parsed **What I did** bullets, **Impact**, **Behaviours Detected (%)**, **Next Steps**, optional **Anything tough?** challenges/blockers, and date backdating. |
| **Timeline** | Chronological grouped feed with keyword search, category filter chips, date presets / range filtering, and `Today` indicator. |
| **Weekly Recaps & 1-Click Exports** | Structured weekly recaps (`This Week`, metric tiles, Wins, Challenges, Focus Areas), **4-week / 8-week Progress Reports**, **1-Click Copy for Slack / Manager Email**, and **Quarter PDF & Full-Year Markdown** review exports. |
| **Drafts & Review Wizard** | Generate editable, auto-saved drafts for **1:1 with manager**, **Self-assessment**, **Weekly update**, **Sprint update**, or **Custom** prompts with Slack, Email, and Markdown export. |
| **Patterns & Analytics** | Native and web **Radar & Bar** behaviour charts, timeframe presets (`2w`, `1m`, `3m`, `6m`, `All time`), stale-analysis refresh banner, signal explanations, and deep links from evidence quotes straight to entries. |
| **Settings & Parity** | Targets with lifecycle states (`Active`, `Completed`, `Archived`, `Cancelled`), custom behaviour rubrics, team workspaces, multilingual preferences, weekly recap reminder schedules, and Dark Mode. |
| **Product & Releases Site** | Dedicated landing page (`/`) offering both **Web App** access and **Android APK download**, paired with a centralized changelog at `/whats-new`. |

---

## Brand Palette

Droplet's interface across Web and Android is derived directly from the official SVG flame-droplet logo:

| Role | Color | Hex | Usage |
| --- | --- | --- | --- |
| Sunkissed Orange | ![#ea580c](https://img.shields.io/badge/-%23ea580c-ea580c?style=flat-square) | `#ea580c` | Primary actions, active indicators, streaks |
| Amber Flame | ![#ff9100](https://img.shields.io/badge/-%23ff9100-ff9100?style=flat-square) | `#ff9100` | Secondary accents, radar glow, dark mode primary (`#f97316`) |
| Solar Gold | ![#ffc400](https://img.shields.io/badge/-%23ffc400-ffc400?style=flat-square) | `#ffc400` | Highlights and brand mark geometry |
| Warm Paper | ![#fffdf9](https://img.shields.io/badge/-%23fffdf9-fffdf9?style=flat-square) | `#fffdf9` | Light mode background |
| Espresso Obsidian | ![#1c1917](https://img.shields.io/badge/-%231c1917-1c1917?style=flat-square) | `#1c1917` | Primary text and dark mode base (`#12100e`) |
| Destructive | ![#dc2626](https://img.shields.io/badge/-%23dc2626-dc2626?style=flat-square) | `#dc2626` | Delete and sign-out actions only |

---

## Project Structure

```text
daily-wins-tracker/
├── public/                     # Web static assets (logo.svg, favicon.png, favicon.ico, downloads/)
│   └── downloads/              # Latest Android release APK & product demo video (droplet-promo.mp4)
├── src/                        # Web app & product site (TanStack Start + React 19 + Tailwind v4)
│   ├── components/             # Shared Logo, ContributionGraph & UI primitives
│   ├── features/dashboard/     # Shared dashboard forms & views
│   ├── integrations/supabase/  # Supabase client & generated DB types
│   ├── lib/                    # Releases config, exportFormatters, notifications, dropletMeta
│   └── routes/                 # Landing (/), Releases (/whats-new), App (/app/*)
├── droplet-mobile/             # Android app (Expo SDK 54 + React Native + NativeWind v4)
│   ├── android/                # Native Android project + DropletWidgetProvider home widget
│   ├── app/                    # Expo Router screens: (auth), (tabs), entry/[id], drafts, review
│   ├── assets/                 # App launcher icons, adaptive icon, padded splash screen
│   ├── components/             # Shared mobile header, vector BrandLogo, ContributionGraph
│   ├── features/dashboard/     # VoiceRecorder (expo-av) & QuickLogForm
│   └── lib/                    # Sunkissed Orange theme, notifications, exportFormatters, auth
└── supabase/                   # Database migrations & Edge Functions (generate-review, transcribe)
```

---

## Getting Started

### Prerequisites

- **Node.js** 18–20 (Android builds) / 20+ (Web)
- **Supabase** project with a `GROQ_API_KEY` Edge Function secret
- **Java 21 + Android SDK** *(only needed to compile the Android APK locally)*

### 1. Supabase Backend

Link your Supabase project, apply migrations, and deploy the Edge Functions:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push --remote
npx supabase functions deploy generate-review
npx supabase functions deploy transcribe
```

Set your Groq secret in the Supabase Dashboard (or CLI):

```bash
npx supabase secrets set GROQ_API_KEY=your_groq_api_key
```

### 2. Web App & Product Page

```bash
npm install
npm run dev      # Start local dev server on http://localhost:3000
npm run build    # Build standalone production bundle (dist/client & dist/server)
```

Environment variables (`.env`):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-or-publishable-key>
```

### 3. Android App (`droplet-mobile/`)

```bash
cd droplet-mobile
npm install
npx expo start
```

Environment variables (`droplet-mobile/.env`):

```env
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-or-publishable-key>
```

Build a release APK locally:

```bash
cd droplet-mobile/android
.\gradlew.bat assembleRelease
```

The APK is output to `droplet-mobile/android/app/build/outputs/apk/release/app-release.apk`.

---

## Releases

Release notes and the Android APK download URL are maintained in a single file: **[`src/lib/releases.ts`](src/lib/releases.ts)**.

To publish a new version:
1. Upload the new APK (for example to GitHub Releases or Supabase Storage).
2. Update `LATEST_ANDROID_APK_URL` and add a new entry at the top of the `RELEASES` array in `src/lib/releases.ts`.
3. Rebuild & deploy the web app — both the landing page (`/`) and changelog (`/whats-new`) update automatically.

---

<div align="center">
  <img src="public/logo.svg" alt="Droplet" width="28" />
  <br />
  <sub>Droplet — calm, evidence-backed career tracking.</sub>
</div>

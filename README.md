<div align="center">
  <img src="public/logo.png" alt="Droplet Logo" width="112" height="112" />

  <h1>Droplet</h1>

  <p>
    <strong>Work performance intelligence across Web and Android.</strong><br />
    Capture daily wins by voice or text and turn them into structured evidence, weekly recaps, behaviour patterns, and review-ready drafts.
  </p>

  <p>
    <img alt="Version" src="https://img.shields.io/badge/release-v1.3.0-1d4ed8?style=flat-square" />
    <img alt="Web" src="https://img.shields.io/badge/web-TanStack%20Start%20%2B%20React%2019-1d4ed8?style=flat-square" />
    <img alt="Mobile" src="https://img.shields.io/badge/android-Expo%20%2B%20React%20Native-0ea5e9?style=flat-square" />
    <img alt="Backend" src="https://img.shields.io/badge/backend-Supabase%20%2B%20Groq-0f172a?style=flat-square" />
  </p>

  <p>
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

## Features

| Area | Capabilities |
| --- | --- |
| **Daily Capture** | Record voice notes with Whisper transcription (`expo-av` + Groq) or write quick entries, with a post-entry confirmed state and daily action suggestions (`For today`). |
| **Entry Analysis** | Dedicated entry detail view with AI-parsed **What I did** bullets, **Impact**, **Behaviours Detected (%)**, **Next Steps**, optional **Anything tough?** challenges/blockers, and date backdating. |
| **Timeline** | Chronological grouped feed with keyword search, category filter chips, date presets / range filtering, and `Today` indicator. |
| **Weekly & Multi-Week Recaps** | 7-day M–S check-in strip, structured weekly recaps (`This Week`, 4 metric tiles, Wins, Challenges, Behaviour Highlights, Focus Areas), copy/share/TXT export, and **4-week / 8-week Progress Reports**. |
| **Drafts & Review Wizard** | Generate editable, auto-saved drafts for **1:1 with manager**, **Self-assessment**, **Weekly update**, **Sprint update**, or **Custom** prompts, with Markdown export and a Saved Drafts archive. |
| **Patterns & Analytics** | Native and web **Radar & Bar** behaviour charts, timeframe presets (`2w`, `1m`, `3m`, `6m`, `All time`), stale-analysis refresh banner, signal explanations, and deep links from evidence quotes straight to entries. |
| **Settings & Parity** | Targets with lifecycle states (`Active`, `Completed`, `Archived`, `Cancelled`), custom behaviour rubrics & advanced levels, team workspaces, multilingual preferences, weekly recap reminder schedules, AI usage meter, and Dark Mode. |
| **Product & Releases Site** | Dedicated landing page (`/`) offering both **Web App** access and **Android APK download**, paired with a centralized changelog at `/whats-new`. |

---

## Brand Palette

Droplet's interface across Web and Android is derived directly from the official logo:

| Role | Color | Hex | Usage |
| --- | --- | --- | --- |
| Primary Cobalt | ![#1d4ed8](https://img.shields.io/badge/-%231d4ed8-1d4ed8?style=flat-square) | `#1d4ed8` | Primary actions, active indicators, charts |
| Aqua Sky | ![#67e8f9](https://img.shields.io/badge/-%2367e8f9-67e8f9?style=flat-square) | `#67e8f9` | Subtle highlights and chart node accents |
| Alabaster Paper | ![#f8fafc](https://img.shields.io/badge/-%23f8fafc-f8fafc?style=flat-square) | `#f8fafc` | Light mode background |
| Slate Ink | ![#0f172a](https://img.shields.io/badge/-%230f172a-0f172a?style=flat-square) | `#0f172a` | Primary text and dark mode base (`#0b1120`) |
| Destructive | ![#dc2626](https://img.shields.io/badge/-%23dc2626-dc2626?style=flat-square) | `#dc2626` | Delete and sign-out actions only |

---

## Project Structure

```text
daily-wins-tracker/
├── public/                     # Web static assets (logo.png, favicon.png)
├── src/                        # Web app & product site (TanStack Start + React 19 + Tailwind v4)
│   ├── components/             # Shared Logo & UI primitives
│   ├── features/dashboard/     # Shared dashboard forms & views
│   ├── integrations/supabase/  # Supabase client & generated DB types
│   ├── lib/                    # Releases config, metadata helpers, auth, theme
│   └── routes/                 # Landing (/), Releases (/whats-new), App (/app/*)
├── droplet-mobile/             # Android app (Expo SDK 54 + React Native + NativeWind v4)
│   ├── app/                    # Expo Router screens: (auth), (tabs), entry/[id], drafts, review
│   ├── assets/                 # Official app icons, adaptive icon, splash screen
│   ├── components/             # Shared mobile header, BrandLogo, category badges
│   ├── features/dashboard/     # VoiceRecorder (expo-av) & QuickLogForm
│   └── lib/                    # Theme variables (Light/Dark), helpers, auth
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
  <img src="public/logo.png" alt="Droplet" width="28" />
  <br />
  <sub>Droplet — calm, evidence-backed career tracking.</sub>
</div>

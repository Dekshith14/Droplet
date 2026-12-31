export type ReleasePlatform = "Android" | "Web" | "Backend";

export interface ReleaseChange {
  type: "Added" | "Improved" | "Fixed";
  text: string;
}

export interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  platforms: ReleasePlatform[];
  apkUrl?: string;
  apkSize?: string;
  changes: ReleaseChange[];
}

/**
 * Update this URL whenever you host a new APK (e.g., GitHub Releases, Supabase Storage, or /downloads/droplet.apk).
 */
export const LATEST_ANDROID_APK_URL = "/downloads/droplet-latest.apk";

/**
 * Single source of truth for Droplet releases and updates.
 * Add new releases at the top of this array.
 */
export const RELEASES: ReleaseEntry[] = [
  {
    version: "v1.6.0",
    date: "Dec 31, 2026",
    title: "Droplet Homepage, Personal Space & Interactive Wellness Widgets",
    summary:
      "Major workspace update uniting Droplet Professional work tracking with the Ambitious Planner 2027 Personal suite: adds a Droplet Homepage chooser, segmented mode & theme switching, offline NLP planning, anatomical Workout body selector, pouring Water glass physics, Focus ring, customizable layout placement, and a clean grid-free UI.",
    platforms: ["Android", "Web", "Backend"],
    apkUrl: LATEST_ANDROID_APK_URL,
    apkSize: "14.93 MB (arm64-v8a)",
    changes: [
      { type: "Added", text: "Droplet Homepage launcher choosing between Personal (goals, habits, planner, wellness, streaks) and Professional (daily work wins, recaps, patterns, reviews)." },
      { type: "Added", text: "Interactive Personal Wellness Suite across Web & Android: tappable 3D Workout anatomy body (front & back), sloshing pouring Water glass animation, and persistent Focus Pomodoro ring." },
      { type: "Added", text: "Offline single-sentence NLP capture (with voice on Web), Week/Month/Later scheduling, Goals with milestones & progress, Journal, and .ics calendar / JSON backup exports." },
      { type: "Added", text: "Customizable Today layout on Web (drag-and-drop, 2 Columns / 4 Across / Stacked, Wide/Half, hide/restore) and Mobile (reorder, Half/Full row sizing, hide/restore) synced with planner state." },
      { type: "Added", text: "Personal Planner Supabase cloud sync migration (public.personal_planner_state) with strict owner-only RLS policies." },
      { type: "Improved", text: "Moved Daily Goal Consistency heatmap, streaks, and multi-stage reminders exclusively into Personal, unified every surface in Sunkissed Orange, replaced horizontal day scrolling with an aligned 7-day selector, added segmented Personal/Pro + Light/Dark top controls, and removed background grid lines." },
    ],
  },
  {
    version: "v1.5.1",
    date: "Dec 27, 2026",
    title: "Offline Mode, Native Persistent Alarms & 5 Monthly Freezes",
    summary:
      "Reliability update adding full offline viewing and entry queuing on Android, a 100% native AlarmManager notification engine that fires offline and stays in the notification shade until acted on, a launch freeze fix, and 5 monthly streak freezes across Web and Mobile.",
    platforms: ["Android", "Web"],
    apkUrl: LATEST_ANDROID_APK_URL,
    apkSize: "14.67 MB (arm64-v8a)",
    changes: [
      { type: "Added", text: "Full offline app support on Android: persistent session snapshot, 30-day cached queries across all screens, and automatic syncing for entries logged offline." },
      { type: "Added", text: "Native Android AlarmManager.setAlarmClock reminder engine with boot persistence and WakeLock support so notifications fire reliably with zero network." },
      { type: "Added", text: "Persistent goal reminder notifications past the scheduled goal time with one-tap Mark Done and Dismiss actions." },
      { type: "Improved", text: "Increased Goal Streak Freeze allowance from 2 to 5 grace days per month on both Web and Android." },
      { type: "Fixed", text: "Fixed rare infinite timer reset on the Android launch intro overlay when background session sync completed mid-animation." },
    ],
  },
  {
    version: "v1.5.0",
    date: "Dec 25, 2026",
    title: "Android Widget, Streak Freeze, 1-Click Exports & 14.65 MB Hardened Build",
    summary:
      "Major capability, reliability, and security update: adds an interactive Android Home Screen Widget, Goal Streak Freeze recovery, 1-click Slack/Email & PDF/Markdown exports, multi-day notification reliability, a refined launch animation, and cuts Android APK size by 82.6%.",
    platforms: ["Android", "Web", "Backend"],
    apkUrl: LATEST_ANDROID_APK_URL,
    apkSize: "14.65 MB (arm64-v8a)",
    changes: [
      { type: "Added", text: "Native Android Home Screen Widget showing live goal streak, 7-day sunkissed heatmap squares, and 1-tap Mic & Quick Log shortcuts." },
      { type: "Added", text: "Goal Streak Freeze / Recovery allowing 2 grace days per month directly inside the Daily Goal Consistency Graph on Web and Android." },
      { type: "Added", text: "1-Click Manager Check-in exports for Slack and Email on Weekly Recaps and Drafts." },
      { type: "Added", text: "Performance Review exports for Quarter PDF (with embedded SVG consistency heatmap) and Full-Year Markdown (.md)." },
      { type: "Improved", text: "Pre-schedules a rolling multi-day horizon of exact Android goal alarms with USE_EXACT_ALARM & foreground resync, plus cloud metadata backup so reminders persist reliably." },
      { type: "Improved", text: "Daily Check-in, Home streak, and Contribution Graph now track daily goal check-ins independently from weekly work entries." },
      { type: "Improved", text: "Reduced Android release APK size from 84.0 MB down to 14.65 MB via arm64-v8a targeting, R8 shrinking, resource stripping, and native library compression." },
      { type: "Improved", text: "Security hardening across the stack: release keystore signing, allowBackup=false, usesCleartextTraffic=false, strict Postgres RLS policies, CSP-isolated print exports, and Edge Function JWT/rate-limit enforcement." },
      { type: "Fixed", text: "Fixed Android launch black screen / clipped logo with padded Android 12+ splash assets, dark/light theme matching, and a smooth Reanimated droplet launch sequence." },
      { type: "Fixed", text: "Replaced the keyboard-obstructed target reminder time input with keyboard-free Hour/Minute steppers and closed-eyes static icons matching logo.svg." },
    ],
  },
  {
    version: "v1.4.0",
    date: "Dec 16, 2026",
    title: "Sunkissed Orange identity, Goal Reminders & Consistency Graph",
    summary:
      "Refreshed the entire Web and Android experience with the new animated SVG flame-droplet logo and Sunkissed Orange palette, plus personalized multi-stage goal notifications and a GitHub-style consistency contribution graph.",
    platforms: ["Android", "Web"],
    apkUrl: LATEST_ANDROID_APK_URL,
    apkSize: "Universal APK",
    changes: [
      { type: "Added", text: "Official animated SVG logo, freshly generated favicons, Android adaptive icons, and Sunkissed Orange theme across Web and Android." },
      { type: "Added", text: "Multi-stage personalized goal notifications firing at 10m, 5m, 2m, 1m before, and at your scheduled goal time (Android native + Web Notification API)." },
      { type: "Added", text: "GitHub-style Consistency Contribution Graph on Home tracking daily goals, daily entries, or both, with streaks and quick daily check-ins." },
      { type: "Added", text: "Test goal notification trigger in Settings -> Preferences for instant verification." },
      { type: "Improved", text: "Replaced all remaining Cobalt Blue and slate accents with warm paper (#fffdf9), dark obsidian (#12100e), and sunkissed orange (#ea580c) tokens." },
    ],
  },
  {
    version: "v1.3.0",
    date: "Dec 15, 2026",
    title: "Full parity, AI entry analysis & new Cobalt Blue identity",
    summary:
      "Major release introducing the official sleeping droplet brand identity, structured AI entry parsing, Drafts & Review wizard, and full parity across Android and Web.",
    platforms: ["Android", "Web", "Backend"],
    apkUrl: LATEST_ANDROID_APK_URL,
    apkSize: "Universal APK",
    changes: [
      { type: "Added", text: "Official Droplet logo, launcher icon, splash screen, and Cobalt Blue & Aqua theme across Web and Android." },
      { type: "Added", text: "Dedicated Entry Detail view with AI-parsed What I did bullets, Impact, Behaviours Detected (%), Next Steps, and date backdating." },
      { type: "Added", text: "Anything tough? challenges & blockers tracking with AI-suggested chips and custom blocker input." },
      { type: "Added", text: "Prepare a Draft wizard supporting 1:1 with manager, Self-assessment, Weekly update, Sprint update, and Custom prompts with editable sections and Saved Drafts." },
      { type: "Added", text: "Multi-week Progress Reports (4-week and 8-week rollups) and structured Weekly Recaps with metric tiles, copy, share, and TXT export." },
      { type: "Added", text: "Timeline keyword search, category filters, Today badge, and custom date presets." },
      { type: "Added", text: "For today daily action suggestions modal and post-entry confirmation state on Home." },
      { type: "Improved", text: "Patterns now includes timeframe presets, stale-analysis refresh banner, delete history, Signals info tooltip, and clickable View links back to entries." },
      { type: "Improved", text: "Full Settings parity on Android: Target lifecycle status, Behaviour rubrics & advanced levels, Team creation, multilingual Preferences, AI usage meter, and Help tab." },
      { type: "Fixed", text: "Android edge-to-edge status bar contrast, dark system icons, and floating tab bar overlap with the 3-button navigation bar." },
    ],
  },
  {
    version: "v1.2.0",
    date: "May 4, 2026",
    title: "Mobile voice capture & native Expo app",
    summary:
      "Launched the native Android companion app with voice recording, Groq Whisper transcription, and Supabase sync.",
    platforms: ["Android", "Backend"],
    changes: [
      { type: "Added", text: "Native voice recording via expo-av with automatic Whisper transcription." },
      { type: "Added", text: "Streak calculation and recent entries feed synced with Supabase." },
      { type: "Added", text: "Radar and Bar behaviour map charts rendered natively with react-native-svg." },
    ],
  },
  {
    version: "v1.1.0",
    date: "Apr 27, 2026",
    title: "Targets, custom behaviours & team workspaces",
    summary:
      "Added structured goals, customizable behaviour frameworks, and team workspace foundations.",
    platforms: ["Web", "Backend"],
    changes: [
      { type: "Added", text: "Targets management supporting Annual Goals, OKRs, Rocks, KPIs, Projects, and Skills." },
      { type: "Added", text: "Custom behaviour definitions with Expected, Leading, Excelling, and anti-pattern levels." },
      { type: "Added", text: "Multilingual input/output language preferences and weekly recap reminder schedules." },
    ],
  },
  {
    version: "v1.0.0",
    date: "Apr 19, 2026",
    title: "Droplet initial launch",
    summary:
      "First release of Droplet — capture daily work wins effortlessly and turn them into review-ready evidence.",
    platforms: ["Web", "Backend"],
    changes: [
      { type: "Added", text: "Daily win logging with categories (Leadership, Delivery, Collaboration, Learning, Other)." },
      { type: "Added", text: "Chronological Timeline and AI-generated Behaviours Analysis." },
    ],
  },
];

export const LATEST_RELEASE = RELEASES[0];

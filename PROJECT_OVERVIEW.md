# Ayati — Quran Desktop Companion: Full Project Overview

## What is Ayati?

Ayati is a cross-platform **Electron desktop application** that serves as a Quran-focused daily companion. A small animated pixel-art pet lives permanently on your desktop. It surfaces relevant Quran verses (ayahs) based on what you are working on, reminds you about prayers and tasks, runs focus sessions, and optionally syncs bookmarks, notes, and reading streaks with your Quran Foundation account.

- **Author:** Mikhail Wijanarko
- **Version:** 0.1.4
- **License:** Custom (see LICENSE)
- **Homepage:** https://ayati-website.vercel.app/
- **Repository:** https://github.com/mwijanarko1/ayati-quran-desktop-companion

---

## Core Concept / User Loop

1. A small pet stays visible on your desktop at all times.
2. You pick a reflection theme (stress, focus, gratitude, work, etc.) **or** the app automatically nudges you when you switch applications.
3. Ayati ranks and displays a relevant Quran ayah with Arabic text, translation, tafsir, and recitation.
4. You save bookmarks, add notes, and organize ayahs into collections — synced to your Quran Foundation account.
5. The pet also tracks prayer times, runs Pomodoro focus sessions, and manages to-dos.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 28 |
| UI framework | React 18 |
| Build tool | Vite 5 (multi-entry) |
| Styling | Tailwind CSS 3 + shadcn/ui + Radix UI |
| Language | TypeScript (strict mode) |
| Package manager | Bun 1.3.10 |
| Persistence | `electron-store` (JSON config) |
| Quran Arabic rendering | `sql.js` (SQLite WASM) via bundled QUL repository |
| Image processing | `sharp` |
| Animation | `motion` (Framer Motion) |
| Testing | Vitest + jsdom + Testing Library |
| Auto-updates | `electron-updater` |
| Date parsing | `chrono-node` + `date-fns` |
| File watching | `chokidar` |
| Active app detection | `active-win` |
| Icons | `lucide-react` + `@iconify/react` |

---

## Architecture Overview

### Process Model

```
┌─────────────────────────────────────────────────────────┐
│                  Electron Main Process                   │
│  main.ts (~4000+ lines) — all orchestration, IPC, state │
│                                                         │
│  Services: ClawBotClient · BundledQulRepository         │
│            Watchers · electron-store · prayer/pomodoro  │
└───────────────────┬─────────────────────────────────────┘
                    │  IPC (contextBridge: window.ayati)
         ┌──────────┴────────────┐
         │     preload.ts        │  ~90+ IPC channels
         └──────────┬────────────┘
                    │
   ┌────────────────┼───────────────────────────────────┐
   │  10 separate BrowserWindows (each is a React app)  │
   └────────────────────────────────────────────────────┘
```

**Key architectural decision:** All state lives in the **main process**. Each renderer window is a standalone React app that communicates exclusively through IPC. There is no shared renderer state.

### Window Architecture (10 Windows)

| Window | Style | macOS Level | Role |
|---|---|---|---|
| `petWindow` | Transparent, frameless | `screen-saver` +20 | Animated pixel-art pet |
| `petChatWindow` | Transparent, frameless | `pop-up-menu` | Speech bubble / ayah card |
| `petPomodoroTimerWindow` | Frameless | `screen-saver` +25 | Countdown strip above pet |
| `petContextMenuWindow` | Transparent, frameless | `screen-saver` +30 | Right-click menu |
| `assistantWindow` | Frameless | `pop-up-menu` | Main panel (5 tabs) |
| `chatbarWindow` | Transparent, frameless | `pop-up-menu` | Quick AI input bar |
| `screenshotQuestionWindow` | Transparent, frameless | `pop-up-menu` | Reflection capture modal |
| `workspaceBrowserWindow` | Frameless | `screen-saver` | File explorer |
| `onboardingWindow` | Normal | `pop-up-menu` | First-run wizard |
| `tray` | System tray icon | Menu bar | Toggle visibility |

All companion panels position themselves relative to the pet window via `getWindowPositionNearAnchor()`.

### IPC Channel Groups (`window.ayati.*`)

| Group | Example Channels |
|---|---|
| Window controls | `toggle-assistant`, `open-assistant`, `pet-drag` |
| Pet | `show-pet-chat`, `pet-clicked`, `execute-pet-action`, `move-pet-to` |
| Settings | `get-settings`, `update-settings`, hotkey capture |
| Quran / Reflections | `capture-ayah-reflection`, `save-ayah-reflection`, `get-ayah-tafsir`, `get-ayah-audio`, `qul-*` |
| Prayers | `prayer-settings-*`, `prayer-times-get`, `prayer-times-refresh` |
| Todos | `todo-create`, `todo-complete`, `todo-delete` |
| Pomodoro | `pomodoro-start`, `pomodoro-pause`, `pomodoro-complete` |
| AI | `send-to-clawbot`, `start-clawbot-stream`, `ask-about-screen` |
| Screen | `capture-screen`, `capture-screen-with-context` |
| Workspace | `list-workspace-directory`, `preview-workspace-file` |
| Updates | `update-check`, `update-download`, `update-install` |
| Onboarding | `validate-gateway`, `onboarding-complete` |

---

## Source Tree

```
src/
├── main/                         # Electron main process (Node.js)
│   ├── main.ts                   # ~4000+ lines — ALL window creation, IPC, orchestration
│   ├── preload.ts                # contextBridge (window.ayati) ~90+ channels
│   ├── store.ts                  # electron-store schema + migrations
│   │
│   ├── ayah-types.ts             # All TypeScript types (reflections, prayer, todos, pomodoro)
│   ├── ayah-reflection-store.ts  # Pure state mutation for AyahLensState
│   ├── ayah-reflection-content.ts# Verse content fetcher with fallback chain
│   ├── ayah-fallbacks.ts         # CURATED_AYAH_CANDIDATES — hand-curated verse/reflection pairs
│   ├── ayah-theme-engine.ts      # Scene→verse ranking algorithm with feedback learning
│   ├── ayah-scene-analyzer.ts    # AI screen analysis prompt (legacy)
│   ├── ayah-contextual-nudges.ts # App-switch nudges + timed verse reminders
│   ├── ayah-manual-reflection.ts # Manual reflection from user-chosen theme
│   │
│   ├── ai-providers.ts           # AI provider configs
│   ├── ai-provider-defaults.ts   # Default provider/model values
│   ├── clawbot-client.ts         # AI chat client (OpenAI + Anthropic protocols)
│   │
│   ├── quran-foundation-client.ts# OAuth2 + Content/User API client
│   ├── quran-runtime-config.ts   # Quran API config resolution
│   ├── quran-oauth-scopes.ts     # OAuth scope definitions
│   ├── quran-surah-verse-counts.ts
│   │
│   ├── qul/                      # Quran Unicode Layout — bundled rendering engine
│   │   ├── bundled-qul-repository.ts # SQLite-backed QUL via sql.js
│   │   ├── qul-types.ts          # Mushaf keys, renderer kinds
│   │   ├── qul-paths.ts          # Font asset path resolution
│   │   └── qul-font-packs.ts     # Font presence detection
│   │
│   ├── watchers.ts               # active-win focus monitor + chokidar file watcher
│   ├── window-positioning.ts     # Smart panel positioning near pet anchor
│   ├── window-stacking-policy.ts # Assistant stacking rules
│   ├── window-visibility-policy.ts# Hide-on-blur policies per window
│   ├── window-selection.ts       # Preferred window for focus
│   ├── window-title.ts           # macOS System Events title fallback
│   │
│   ├── prayer-times-client.ts    # AlAdhan API client
│   ├── prayer-awareness.ts       # Prayer reminder logic
│   ├── pomodoro-store.ts         # Pomodoro session state machine
│   ├── todo-store.ts             # Todo CRUD
│   │
│   ├── hotkeys.ts                # Global hotkey registration
│   ├── updates.ts                # Auto-update state machine
│   ├── single-instance.ts        # Single-instance enforcement
│   └── *.test.ts                 # Co-located test files
│
├── renderer/                     # React apps (Vite multi-entry, 7 HTML entry points)
│   ├── pet/                      # Pet sprite window
│   │   ├── Pet.tsx               # Idle behaviors, drag, moods, sleep
│   │   ├── SpritePet.tsx         # Canvas WebP spritesheet renderer
│   │   ├── pet-sprite-logic.ts   # Visual state → clip ID resolution
│   │   └── pet-sprite-atlas.ts   # Atlas definitions, clip frames
│   ├── pet-chat/                 # Speech bubble overlay (PetChat.tsx)
│   ├── pet-context-menu/         # Right-click menu (PetContextMenu.tsx)
│   ├── assistant/                # Main panel — 5-tab UI (Assistant.tsx)
│   ├── chatbar/                  # Quick AI input bar (ChatBar.tsx)
│   ├── screenshot-question/      # Ayah reflection modal
│   │   ├── ScreenshotQuestion.tsx
│   │   └── AyahVerseCard.tsx     # Verse display with tafsir, audio, notes, feedback
│   ├── workspace-browser/        # File explorer (WorkspaceBrowser.tsx)
│   ├── pomodoro-timer/           # Countdown strip (PomodoroTimer.tsx)
│   ├── onboarding/               # First-run wizard (Onboarding.tsx)
│   └── components/               # Shared UI components
│       ├── QulArabicText.tsx     # Quranic Arabic with QUL font + tajweed
│       ├── MarkdownMessage.tsx
│       ├── HotkeyInput.tsx
│       ├── AiProviderSettingsFields.tsx
│       └── GatewaySetupModal.tsx
│
├── shared/                       # Shared between main + renderer
│   ├── types.ts
│   ├── pet-window-size.ts
│   ├── pet-appearance.ts
│   ├── pomodoro-client.ts
│   ├── prayer-schedule.ts
│   ├── tajweed-markup.ts
│   └── quran-reciter-preferences.ts
│
└── test/
    └── setup.ts                  # Vitest global setup
```

---

## Features In Detail

### 1. Quran Reflection System

The core feature loop:

```
Theme Selection  →  Ayah Ranking  →  Content Fetch  →  QUL Rendering  →  Display
```

- **Theme Picker:** 13 themes — general remembrance, stress, focus, gratitude, beauty, patience, uncertainty, moderation, conflict, study, planning, work, distraction.
- **Ayah Ranking (`ayah-theme-engine.ts`):** Ranks `CURATED_AYAH_CANDIDATES` (hand-curated verse/reflection pairs) using theme match confidence, user feedback signals, and recency penalties.
  - Relevant feedback: `+18` boost to theme score.
  - Not-relevant pair: `-60` penalty.
  - Not-relevant theme: `-16` penalty.
- **Content Fetch (`ayah-reflection-content.ts`):** Primary = Quran Foundation API; fallback = hardcoded bundled data.
- **QUL Rendering:** `BundledQulRepository` loads from a bundled SQLite database (via `sql.js` WASM), selects the mushaf font, and renders Uthmani Arabic text with optional tajweed coloring.
- **Display:** `QulArabicText` component with RTL layout and tajweed color palette.
- **Alternate Ayahs:** Show next-ranked candidates for the same theme.
- **Feedback Loop:** Mark reflections relevant or not-relevant to tune future rankings.
- **Share Card:** Copy a branded card with Arabic text, translation, and notes to clipboard.

### 2. Quran Foundation Integration

Full OAuth2 PKCE flow with backend proxy for production builds:

| API | Usage |
|---|---|
| `GET /verses/by_key/{key}` | Arabic text + translation |
| `GET /tafsirs/{id}/by_ayah/{key}` | Tafsir snippets |
| `GET /recitations/{id}/by_ayah/{key}` | Recitation audio |
| `POST /auth/v1/bookmarks` | Save bookmark |
| `POST /auth/v1/notes` | Save personal notes |
| `POST /auth/v1/collections` | Create collections |
| `POST /auth/v1/collections/{id}/bookmarks` | Add ayah to collection |
| `POST /auth/v1/activity-days` | Log reading activity |
| `GET /auth/v1/streaks/current-streak-days` | Reading streak |
| `GET /oauth2/auth` + `POST /oauth2/token` | PKCE sign-in + refresh |

**Token security:** Tokens are encrypted using OS-level Electron safe storage. Client secrets never live in the desktop app for production builds — token exchange is delegated to the Ayati Vercel backend.

**Offline support:** Local fallback data + pending-sync state for all user actions when offline or not signed in.

### 3. Pet Companion System

**5 Pet Appearances:** ayah (default), bolt, cloudlet, cosmo, boba

**Rendering:** `SpritePet.tsx` renders to `<canvas>` using WebP spritesheets + `atlas.json` files that define 20 clip types per appearance (idle, running, waving, jumping, sleeping, curious, excited, etc.). Frames animate at atlas-defined FPS.

**Behaviors (weighted idle system):**

| Behavior | Description |
|---|---|
| blink | Eyes close/open |
| look_around | Head/eyes scan left and right |
| snip_claws | Paw animation |
| wiggle | Body wiggle |
| stretch | Stretch animation |
| yawn | Yawn animation |
| wave | Wave at user |
| wander | Random short movement across screen |

**Additional pet states:**
- Sleep cycle: doze → sleeping after 60s idle
- Wake flight: upward bounce on wake
- Camera snap flash on screen capture
- Attention seeker: periodic drift toward cursor
- Draggable with directional run animation
- Poke/click reactions
- Mood system driven by ClawBot chat responses

### 4. Prayer Awareness

- **Data source:** AlAdhan API by city + country.
- **20+ calculation methods:** MWL, ISNA, Umm Al-Qura, JAKIM, Egypt, Karachi, Tehran, Singapore, and more.
- **Juristic schools:** Shafi/Maliki/Hanbali or Hanafi for Asr calculation.
- **Configurable lead-time reminders** before each prayer.
- **Quiet windows:** Suppress all nudges during prayer times.
- **10+ location presets** across multiple countries.

### 5. Task Management

- Create todos with title, notes, priority, due date, and reminder time.
- Pet notifies you when a task reminder fires.
- Mark complete or delete from the Assistant panel.

### 6. Pomodoro Timer

- Configurable focus, short break, and long break durations.
- Link sessions to specific tasks.
- Tiny countdown strip displayed above the pet.
- Pet notifies on session completion.
- Session history tracked in the Assistant panel.

### 7. AI Provider Support

Ayati supports multiple AI providers via an OpenAI-compatible interface:

| Provider | Base URL | Default Model |
|---|---|---|
| OpenRouter | `https://openrouter.ai/api/v1` | `google/gemma-4-31b-it:free` |
| OpenAI | `https://api.openai.com/v1` | `gpt-5.2` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-3-flash-preview` |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| Claude (Anthropic) | `https://api.anthropic.com/v1` | `claude-sonnet-4-20250514` |
| Grok (xAI) | `https://api.x.ai/v1` | `grok-4.20-reasoning` |
| Kimi (Moonshot AI) | `https://api.moonshot.ai/v1` | `kimi-k2.5` |
| GLM (Z.AI) | `https://api.z.ai/api/paas/v4` | `glm-5.1` |

OpenAI-compatible providers use `/chat/completions`; Claude uses `/messages` with Anthropic headers. All AI is optional — the core Quran reflection flow works without any AI credentials.

### 8. Chat & Assistant (AI Features)

- **Streaming Chat (`chatbar`):** Real-time streaming responses in the quick input bar.
- **Screen Analysis:** Ask AI to analyze your current screen via screenshot capture.
- **Pet Chat:** Click the pet to open a speech bubble with AI responses and quick replies.
- **Chat History:** Persistent across sessions.
- **Built-in prompts:** Quranic guidance, day summaries.

### 9. Contextual Nudges

- `active-win` monitors which app has focus.
- Rule-based nudge system fires Quran reminders on app switches.
- Sensitive app and sensitive title suppression to avoid interrupting focused work.
- Optional window-title watching for more granular context.
- Timed periodic reminders at a user-defined interval.

### 10. Workspace Browser

- Browse the Ayati local workspace directory.
- Preview markdown, JSON, and image files inline.
- Open files or folders in the default system application.

### 11. Reflection History & Day Summary

- Browse all past reflections with search and filter by theme, saved state, and feedback.
- Day recap: reflection count, saved count, notes, and themes.
- Streak display pulled from Quran Foundation or local tracking.

### 12. Auto-Updates

- Update metadata hosted at `https://ayati-website.vercel.app/update/electron`.
- Binary assets downloaded from GitHub Releases.
- Badge indicator in Settings when an update is available.
- Supports macOS Apple Silicon, macOS Intel, and Windows x64.

---

## Keyboard Shortcuts

| Action | Default |
|---|---|
| Open Chat | `Ctrl+Alt+,` / `Cmd+Alt+,` |
| Reflect on Screen | `Ctrl+Alt+/` / `Cmd+Alt+/` |
| Open Assistant | `Ctrl+Alt+.` / `Cmd+Alt+.` |

All shortcuts are fully customizable in Settings.

---

## Customization Options

| Option | Details |
|---|---|
| Pet appearance | ayah, bolt, cloudlet, cosmo, boba |
| Mushaf script | Madani 1421, Indo-Pak Nastaleeq, QPC Nastaleeq, and more |
| Tajweed coloring | Toggle tajweed color markup |
| Translation | Configurable translation resource |
| AI provider | Any supported provider + custom base URL |
| Hotkeys | All 3 global shortcuts configurable |
| Prayer method | 20+ calculation methods |
| Juristic school | Shafi or Hanafi |
| Reminder lead time | Per-prayer configurable |
| Timed reminders | Custom interval for periodic Quran nudges |

---

## Privacy

- **No persistent screenshots:** Screen captures are discarded after a reflection is built.
- **Local history only:** Stores Quran content, text summaries, ayah references, themes, timestamps, notes, feedback, and sync state — nothing else.
- **Encrypted tokens:** OAuth access/refresh tokens encrypted with OS-level Electron safe storage.
- **No client secrets on device:** For production builds, token exchange happens server-side (Vercel).
- **Sanitized errors:** API error messages are sanitized before display.
- Authorization codes, PKCE verifiers, and tokens are never logged.

---

## Config Files

| File | Purpose |
|---|---|
| `vite.config.ts` | Multi-entry Vite build (7 HTML entry points → `dist/renderer/`) |
| `tsconfig.json` | Root TS config (renderer + shared), ES2022, bundler resolution |
| `tsconfig.main.json` | Main process TS config, CommonJS, Node resolution |
| `tsconfig.node.json` | Vite config TS config |
| `tailwind.config.cjs` | Custom font: Satoshi with system fallbacks |
| `vitest.config.ts` | jsdom environment, globals, pattern `src/**/*.test.{ts,tsx}` |
| `postcss.config.cjs` | tailwindcss + autoprefixer |
| `components.json` | shadcn/ui component registry config |
| `.env.example` | Template for local environment variables |

---

## Development & Build Commands

```bash
# Install dependencies
bun install

# Run development (concurrent main TSC + Vite dev server on :5173)
bun run dev

# Run tests
bun run test
bun run test:watch
bun run test:coverage

# Build (renderer Vite + main TSC)
bun run build

# Package for distribution
bun run dist:mac          # macOS (signed + notarized)
bun run dist:mac:unsigned # macOS (no signing, for local testing)
bun run dist:win          # Windows
bun run dist:linux        # Linux
```

### Output Artifacts (`release/`)

- `Ayati - Quran Desktop Companion-<version>.dmg` — macOS Intel
- `Ayati - Quran Desktop Companion-<version>-arm64.dmg` — macOS Apple Silicon
- `*.zip` — macOS auto-update feeds
- `latest-mac.yml` — Electron updater metadata
- Windows NSIS installer

---

## External APIs & Services

| Service | Purpose |
|---|---|
| Quran Foundation Content API | Verse text, translations, tafsir, recitation audio |
| Quran Foundation User API | Bookmarks, notes, collections, streaks, activity |
| Quran Foundation Auth (OAuth2) | User authentication (PKCE flow) |
| AlAdhan API | Prayer times by city/country |
| AI Providers (OpenRouter, OpenAI, Gemini, etc.) | Chat, screen analysis, pet responses |
| Ayati Vercel Backend | OAuth token exchange proxy, update metadata, OAuth redirect |
| GitHub Releases | Update binary distribution |

---

## Key Services (instantiated in `main.ts`)

| Service | File | Role |
|---|---|---|
| `Watchers` | `watchers.ts` | App focus via `active-win` + file watching via `chokidar` |
| `ClawBotClient` | `clawbot-client.ts` | AI chat (OpenAI-compatible + Anthropic Messages protocol) |
| `createStore()` | `store.ts` | `electron-store` persistent config with schema + migrations |
| `AyahLensState` | `ayah-types.ts` | Central state shape (reflections, settings, sync data) |
| `BundledQulRepository` | `qul/bundled-qul-repository.ts` | SQLite-backed Quran Arabic rendering |
| `PrayerAwareness` | `prayer-awareness.ts` | Prayer time monitoring and reminder dispatch |
| `PomodoroStore` | `pomodoro-store.ts` | Focus session state machine |
| `TodoStore` | `todo-store.ts` | Task CRUD and reminder scheduling |
| `Updates` | `updates.ts` | Auto-update state machine via `electron-updater` |

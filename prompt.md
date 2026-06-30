# StudyBuddy — Desktop Study Companion
## Claude Code Build Prompt

---

## What We're Building

A cross-platform **Electron desktop productivity app** for students. A small animated pet companion lives permanently on the desktop. It keeps you focused, reminds you to pray and drink water, and — when you're confused about something on screen — explains it in plain language with one keypress. No switching to ChatGPT for every little thing.

This is built on the Ayati codebase. We are stripping out everything Quran/Islamic-content-specific and rebuilding it as a general study companion.

**App name:** StudyBuddy (working title — rename app display name, window titles, and package name throughout)

---

## Core Features to BUILD

### 1. Animated Pet Companion (keep + extend)
- Keep the existing sprite pet system (`SpritePet.tsx`, atlas/spritesheet pipeline)
- Keep all idle behaviors: blink, look around, wave, wander, stretch, yawn, wiggle, snip
- Keep drag-to-reposition, sleep/doze behavior, mood system
- **Custom avatar support:** User can add their own avatar by dropping a folder into `assets/pets/`. The folder must contain `spritesheet.webp`, `atlas.json`, and `pet.json` matching the existing schema. The Settings panel should show a "Add Custom Avatar" button that opens a folder picker and validates/copies the files.
- Pet appearance picker in Settings should auto-discover all folders inside `assets/pets/` (built-in + user-added)
- Keep right-click context menu, pet chat bubble

### 2. Pomodoro Focus Timer (keep, study-themed)
- Keep the full Pomodoro system: focus sessions, short break, long break
- Keep the countdown strip displayed above the pet
- Keep todo/task linking
- Rename UI copy to study language: "Focus Session", "Study Break", "Long Break"
- Pet reacts at session end (existing behavior, keep as-is)

### 3. Study Task Manager (keep)
- Keep the local todo system: title, notes, priority, due date, reminder time
- Pet notifies when a task reminder fires
- Keep mark complete / delete

### 4. Namaz (Prayer) Reminder (keep, unchanged)
- Keep the full AlAdhan API integration
- Keep all 20+ calculation methods, juristic school selection
- Keep configurable lead-time reminders per prayer
- Keep quiet-window suppression during prayer times
- Keep location presets

### 5. Water Drink Reminder (NEW)
- Simple interval-based reminder: user sets an interval (e.g. every 30 minutes)
- Pet animates and shows a notification bubble: "Time to drink water!"
- Configurable: enable/disable, interval in minutes (15 / 20 / 30 / 45 / 60)
- Tracks "last reminded" time, skips if user recently dismissed
- Settings panel has a dedicated Water Reminder section
- Do NOT count cups or build a hydration tracker — just remind, nothing more

### 6. Screen Explainer (NEW — core feature)
- Global hotkey (default: `Ctrl+Alt+E` / `Cmd+Alt+E`) or a button on the pet context menu: "Explain Screen"
- Captures a screenshot of the active screen
- Sends screenshot + a fixed system prompt to the configured AI provider:
  > "You are a study assistant. Look at this screen and explain what you see in simple, clear language. If there's a slide, diagram, formula, or text — summarize it and explain any terms a student might not know. Be concise: 3–5 sentences max unless the content is complex."
- Response appears in the existing `screenshotQuestionWindow` (repurpose it) — rename it "Explainer"
- The explainer card shows: AI explanation at top, a "Go Deeper" button that sends a follow-up "Explain in more detail", and a text input for a custom follow-up question ("Ask about this slide…")
- Screenshot is discarded after explanation is built (privacy, same as current behavior)
- If no AI provider is configured, show a friendly prompt to add one in Settings
- This replaces the Quran ayah reflection flow in `screenshotQuestionWindow` — remove all ayah/reflection UI from that window

### 7. Quick Word / Concept Explainer (NEW)
- Select any text on screen, then press hotkey `Ctrl+Alt+W` / `Cmd+Alt+W`
- OR: right-click the pet → "Explain Selected Text"
- Reads clipboard content as the input (user copies text first, then presses hotkey)
- Sends to AI: "Define or explain this in 2–3 sentences for a student: [text]"
- Response shows in the pet chat bubble (reuse `petChatWindow`) — no new window needed
- If clipboard is empty, pet says "Copy something first, then ask me!"

### 8. Settings Panel (keep + update)
- Keep the existing Assistant panel with tabs, just rename and reorganize:
  - **Focus** tab: Pomodoro + Tasks (keep as-is)
  - **Reminders** tab: Prayer times + Water reminder (merge into one tab)
  - **Settings** tab: Pet appearance (with custom avatar upload), AI provider, hotkeys
- Remove tabs: Reflections, Chat/Assistant (full chat history), Day Summary, Streak
- AI provider section: keep the multi-provider support but simplify UI — just provider picker, API key field, model field. Remove OpenRouter as default if no key; default to "None (AI features disabled)"

---

## Features to REMOVE (do NOT keep these)

- **Quran reflection system** — remove `ayah-*.ts`, `ayah-reflection-*.ts`, `ayah-theme-engine.ts`, `ayah-scene-analyzer.ts`, `ayah-manual-reflection.ts`, `ayah-contextual-nudges.ts`, `ayah-fallbacks.ts`, `CURATED_AYAH_CANDIDATES`
- **QUL / Quran Arabic rendering** — remove `src/main/qul/`, `BundledQulRepository`, `QulArabicText.tsx`, all QUL font assets, the bundled SQLite Quran database
- **Quran Foundation integration** — remove `quran-foundation-client.ts`, `quran-runtime-config.ts`, `quran-oauth-scopes.ts`, `quran-surah-verse-counts.ts`, all OAuth2 sign-in UI, bookmark/notes/collections/streak UI
- **Onboarding wizard** — remove `onboardingWindow` and `src/renderer/onboarding/`. Replace with a simple first-run tooltip on the pet: "Right-click me to get started"
- **Full chat assistant tab** — remove the streaming chat tab from the assistant panel and `chatbarWindow`. The pet chat bubble (for Quick Word Explainer replies) stays.
- **Workspace browser** — remove `workspaceBrowserWindow` and `src/renderer/workspace-browser/`
- **Contextual app-switch nudges** — remove `ayah-contextual-nudges.ts`, the `active-win` watcher for nudges. Keep `active-win` only if needed for other behavior; otherwise remove the dependency entirely.
- **Auto-updates to Ayati website** — remove `updates.ts` and the update badge/UI. We will add updates back later when there's a new update server.
- **Reflection history tab** — remove entirely
- **Day summary / streak display** — remove entirely
- **Share card (clipboard branded card)** — remove

---

## Architecture Rules (keep from Ayati)

- All state lives in the **main process**. Renderer windows communicate only via IPC.
- Window positioning via `getWindowPositionNearAnchor()` — keep
- `electron-store` for persistence — keep
- Multi-entry Vite build — keep
- TypeScript strict mode — keep
- Tailwind + shadcn/ui — keep

---

## Avatar System Spec (for custom avatar feature)

Existing avatar folder structure (keep exactly):
```
assets/pets/<name>/
  spritesheet.webp   — sprite atlas image
  atlas.json         — clip definitions (name, x, y, w, h, frames, fps)
  pet.json           — metadata (displayName, defaultClip, size)
```

For custom avatar upload:
1. User clicks "Add Custom Avatar" in Settings
2. File picker opens, user selects a folder
3. App validates: folder contains `spritesheet.webp`, `atlas.json`, `pet.json`
4. If valid: copy folder to `userData/custom-pets/<name>/`
5. Pet appearance picker merges built-in (`assets/pets/`) and custom (`userData/custom-pets/`) folders
6. If invalid: show error toast "Missing required files: [list]"
7. User can delete custom avatars from Settings (removes from `userData/custom-pets/`)

---

## File / Window Cleanup Map

| Remove | Replacement |
|---|---|
| `screenshotQuestionWindow` → `AyahReflection` | Repurpose as `explainerWindow` — same window, new content |
| `onboardingWindow` | Delete; add first-run pet tooltip |
| `chatbarWindow` | Delete entirely |
| `workspaceBrowserWindow` | Delete entirely |
| `assistantWindow` Reflections tab | Delete |
| `assistantWindow` Chat tab | Delete |
| `assistantWindow` Quran sign-in UI | Delete |

---

## Environment / API Keys (`.env.local`)

Remove all Quran Foundation variables. Keep:
```
AI_PROVIDER=          # openai | anthropic | gemini | deepseek | openrouter | grok
AI_API_KEY=           # user's key for chosen provider
AI_BASE_URL=          # optional override
AI_MODEL=             # optional model override
```

---

## What NOT to Over-Engineer

- Do not build a full hydration tracker with cup counts, charts, or daily goals — just a reminder interval.
- Do not build a note-taking system — todos + the existing pet chat bubble is enough.
- Do not add a study analytics dashboard.
- Do not add cloud sync for tasks or settings — local only.
- Do not add a "focus music" player or ambient sounds.
- Do not add multiple AI chat windows or a history panel.
- Keep the explainer output stateless — no history needed for screen explanations.

---

## Deliverable Checklist

- [ ] App renamed to StudyBuddy throughout (package.json, window titles, tray tooltip)
- [ ] All Quran/ayah/QUL code removed
- [ ] Quran Foundation OAuth + API client removed
- [ ] Water reminder implemented with configurable interval
- [ ] Screen Explainer window (repurposed from screenshotQuestionWindow) working
- [ ] Quick Word Explainer via clipboard + hotkey working
- [ ] Custom avatar upload + discovery working
- [ ] Settings panel reorganized (Focus / Reminders / Settings tabs only)
- [ ] Onboarding window removed, first-run pet tooltip added
- [ ] chatbarWindow removed
- [ ] workspaceBrowserWindow removed
- [ ] All removed windows cleaned from main.ts IPC handlers
- [ ] `.env.local` template updated (Quran vars removed)
- [ ] README.md rewritten for StudyBuddy

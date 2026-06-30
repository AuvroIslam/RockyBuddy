# StudyBuddy — Desktop Study Companion

A small animated pet that lives on your desktop. It keeps you focused, reminds you to pray and drink water, and explains anything on your screen with one keypress.

---

## Features

### 🐾 Desktop Pet
A small animated character that sits on your desktop at all times. You can drag it anywhere. It reacts to your actions, sleeps when idle, and shows messages in a speech bubble.

Right-click the pet for a quick menu.

---

### ⏱️ Focus Sessions (Pomodoro)
Study in focused blocks of time with a built-in timer.

**How to use:**
1. Press `Ctrl+Alt+.` to open the Assistant
2. Go to the **Focus** tab
3. Set your focus and break duration (default: 25 min focus, 5 min break)
4. Click **Start Focus**
5. A countdown appears above the pet — when time is up, the pet notifies you

You can link a session to a task so you know what you're working on.

---

### ✅ Task Manager
A simple to-do list built into the app.

**How to use:**
1. Open Assistant → **Focus** tab
2. Click **+ Add** to create a task
3. Set a title, priority, and optional due date or reminder time
4. The pet will pop up when a reminder fires
5. Tick the checkbox to complete, or hover and click × to delete

---

### 🕌 Prayer Reminders
Get reminded before each prayer based on your city.

**How to use:**
1. Open Assistant → **Reminders** tab
2. Toggle **Enable prayer reminders** on
3. Pick your country and city
4. Choose your calculation method
5. Set how many minutes before each prayer you want to be reminded
6. Click **Save & Refresh**

The pet shows a message before each prayer time.

---

### 💧 Water Reminders
A simple nudge to drink water at a regular interval.

**How to use:**
1. Open Assistant → **Reminders** tab
2. Toggle **Enable water reminders** on
3. Choose your interval — 15, 20, 30, 45, or 60 minutes

The pet will remind you to drink water at that interval.

---

### 🔍 Screen Explainer
Press a key and the app captures your screen and explains what's on it in plain English. Useful for slides, diagrams, formulas, or anything confusing.

**Hotkey:** `Ctrl+Alt+E`

**How to use:**
1. Have something on your screen (a slide, PDF, diagram)
2. Press `Ctrl+Alt+E`
3. A card pops up with an AI explanation in plain language
4. Click **Go Deeper** for more detail
5. Or type a specific question like *"What does this formula mean?"* and press **Ask**

> Requires an AI key — see [AI Setup](#ai-setup) below.

---

### 📖 Quick Word Explainer
Copy any word or phrase, press a key, and the pet explains it in a few sentences. No need to open ChatGPT for every small thing.

**Hotkey:** `Ctrl+Alt+W`

**How to use:**
1. Select and copy any text (`Ctrl+C`)
2. Press `Ctrl+Alt+W`
3. The explanation appears in the pet's speech bubble

> Requires an AI key — see [AI Setup](#ai-setup) below.

---

## AI Setup

Prayer reminders, water reminders, focus timer, and tasks all work with no AI key. You only need one for the two explainer features.

**Best free option: Groq**

1. Go to **[console.groq.com](https://console.groq.com)** and sign up — free, no credit card needed
2. Click **API Keys** → **Create API Key** — copy it (starts with `gsk_`)
3. In the app: open Assistant → **Settings** tab → AI Provider
4. Paste your key and click **Test connection** to confirm it works

Done. Both explainer features will now work.

---

## Keyboard Shortcuts

| Action | Default Shortcut |
|---|---|
| Open / Close Assistant | `Ctrl+Alt+.` |
| Explain Screen | `Ctrl+Alt+E` |
| Explain Copied Word | `Ctrl+Alt+W` |

All shortcuts can be changed in Assistant → **Settings** tab.

---

## Changing Your Pet

Open Assistant → **Settings** tab → **Pet Appearance** and pick one of the built-in characters (Ayah, Bolt, Cloudlet, Cosmo, Boba).

---

## Running Locally

```bash
# Install dependencies
bun install

# Start in development mode
bun run dev

# Build
bun run build
```

Requires [Bun](https://bun.sh) v1.3+.

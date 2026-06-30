// Core domain types for StudyBuddy

// ── Prayer ────────────────────────────────────────────────────────────────────

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimeEntry {
  name: PrayerName;
  label: string;
  time: string;
  at: number;
  isReminderEnabled: boolean;
}

export interface PrayerDay {
  date: string;
  city: string;
  country: string;
  method: number;
  school: number;
  timezone: string;
  source: string;
  fetchedAt: number;
  prayers: PrayerTimeEntry[];
  error?: string;
}

export interface PrayerSettings {
  enabled: boolean;
  city: string;
  country: string;
  method: number;
  school: 0 | 1;
  reminderLeadMinutes: number;
  quietMinutesAfterPrayer: number;
  hasSavedSettings: boolean;
  use24h: boolean;
}

export interface PrayerState {
  settings: PrayerSettings;
  today: PrayerDay | null;
  tomorrow: PrayerDay | null;
  sentReminderKeys: string[];
}

// ── Todos ─────────────────────────────────────────────────────────────────────

export type TodoPriority = 'high' | 'medium' | 'low' | 'none';

export interface TodoItem {
  id: string;
  title: string;
  notes: string;
  priority: TodoPriority;
  createdAt: number;
  updatedAt: number;
  dueAt: number | null;
  reminderAt: number | null;
  completedAt: number | null;
}

export interface TodoSettings {
  purgeCompletedAfterDays: number;
  petRemindersEnabled: boolean;
}

export interface TodoState {
  settings: TodoSettings;
  items: TodoItem[];
  sentReminderIds: string[];
}

// ── Pomodoro ──────────────────────────────────────────────────────────────────

export type PomodoroSessionKind = 'focus' | 'break';
export type PomodoroSessionStatus = 'running' | 'paused' | 'completed' | 'cancelled';

export interface PomodoroSession {
  id: string;
  kind: PomodoroSessionKind;
  status: PomodoroSessionStatus;
  startedAt: number;
  pausedAt: number | null;
  accumulatedPausedMs: number;
  durationMinutes: number;
  todoId: string | null;
  completedAt: number | null;
}

export interface PomodoroHistoryEntry {
  id: string;
  kind: PomodoroSessionKind;
  startedAt: number;
  completedAt: number;
  durationMinutes: number;
  todoId: string | null;
}

export interface PomodoroSettings {
  focusMinutes: number;
  breakMinutes: number;
  petRemindersEnabled: boolean;
}

export interface PomodoroState {
  settings: PomodoroSettings;
  activeSession: PomodoroSession | null;
  completedFocusCount: number;
  history: PomodoroHistoryEntry[];
  sentCompletionIds: string[];
}

// ── App state (persistent via electron-store) ─────────────────────────────────

export interface AppState {
  prayer: PrayerState;
  todos: TodoState;
  pomodoro: PomodoroState;
}

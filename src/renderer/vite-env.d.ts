/// <reference types="vite/client" />

// Iconify icon web component
declare namespace JSX {
  interface IntrinsicElements {
    'iconify-icon': React.DetailedHTMLProps<
      React.HTMLAttributes<HTMLElement> & {
        icon: string;
        width?: string;
        height?: string;
        flip?: string;
        rotate?: string;
      },
      HTMLElement
    >;
  }
}

type ClawBotProvider =
  | 'openrouter'
  | 'openai'
  | 'gemini'
  | 'deepseek'
  | 'anthropic'
  | 'xai'
  | 'moonshot'
  | 'zai'
  | 'openai-compatible';

type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

interface PrayerTimeEntry {
  name: PrayerName;
  label: string;
  time: string;
  at: number;
  isReminderEnabled: boolean;
}

interface PrayerSettings {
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

interface PrayerDay {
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

interface PrayerTimesBundle {
  today: PrayerDay | null;
  tomorrow: PrayerDay | null;
}

type TodoPriority = 'none' | 'low' | 'medium' | 'high';

interface TodoItem {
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

interface TodoSettings {
  petRemindersEnabled: boolean;
}

type CreateTodoInput = Pick<TodoItem, 'title'> & Partial<Pick<TodoItem, 'notes' | 'priority' | 'dueAt' | 'reminderAt'>>;
type UpdateTodoInput = Partial<Pick<TodoItem, 'title' | 'notes' | 'priority' | 'dueAt' | 'reminderAt'>>;

type PomodoroSessionKind = 'focus' | 'break';

interface PomodoroSettings {
  focusMinutes: number;
  breakMinutes: number;
  petRemindersEnabled: boolean;
}

interface PomodoroActiveSession {
  id: string;
  kind: PomodoroSessionKind;
  status: 'running' | 'paused' | 'completed' | 'cancelled';
  startedAt: number;
  pausedAt: number | null;
  accumulatedPausedMs: number;
  durationMinutes: number;
  todoId: string | null;
  completedAt: number | null;
}

interface PomodoroState {
  settings: PomodoroSettings;
  activeSession: PomodoroActiveSession | null;
  completedFocusCount: number;
  history: Array<{
    id: string;
    kind: PomodoroSessionKind;
    startedAt: number;
    completedAt: number;
    durationMinutes: number;
    todoId: string | null;
  }>;
  remainingMs?: number | null;
}

interface StartPomodoroInput {
  kind: PomodoroSessionKind;
  durationMinutes?: number;
  todoId?: string | null;
}

interface ExplainResult {
  explanation?: string;
  error?: string;
}

interface PetChatMessage {
  id: string;
  text: string;
  quickReplies?: string[];
  footerText?: string;
}

interface AyatiAPI {
  // Window controls
  toggleAssistant: () => void;
  openAssistant: () => void;
  closeAssistant: () => void;
  forcePetSleep: () => void;
  toggleExplainer: () => void;
  closeScreenshotQuestion: () => void;

  // Pet dragging
  dragPet: (deltaX: number, deltaY: number) => void;
  playPetWakeFlight: () => Promise<void>;

  // Pet chat
  showPetChat: (message: PetChatMessage) => void;
  hidePetChat: () => void;
  resizePetChat: (width: number, height: number) => void;
  petChatInteracted: () => void;
  setPetChatAudioPlaying: (isPlaying: boolean) => void;
  onPetChatMessage: (callback: (message: PetChatMessage) => void) => void;
  petChatReply: (reply: string) => void;
  onPetChatReply: (callback: (reply: string) => void) => void;

  // External
  openExternal: (url: string) => void;
  openPath: (path: string) => void;

  // Settings
  getSettings: () => Promise<unknown>;
  updateSettings: (key: string, value: unknown) => Promise<unknown>;
  beginHotkeyCapture: () => Promise<void>;
  endHotkeyCapture: () => Promise<void>;

  // Prayer
  getPrayerSettings: () => Promise<PrayerSettings>;
  updatePrayerSettings: (patch: Partial<PrayerSettings>) => Promise<PrayerSettings>;
  getPrayerTimes: () => Promise<PrayerTimesBundle | null>;
  refreshPrayerTimes: () => Promise<PrayerTimesBundle | null>;

  // Todos
  getTodos: () => Promise<TodoItem[]>;
  onTodosUpdated: (callback: (todos: TodoItem[]) => void) => void;
  updateTodoSettings: (patch: Partial<TodoSettings>) => Promise<TodoSettings>;
  createTodo: (input: CreateTodoInput) => Promise<TodoItem[]>;
  updateTodo: (todoId: string, patch: UpdateTodoInput) => Promise<TodoItem[]>;
  completeTodo: (todoId: string, completed: boolean) => Promise<TodoItem[]>;
  deleteTodo: (todoId: string) => Promise<TodoItem[]>;

  // Pomodoro
  getPomodoroState: () => Promise<PomodoroState>;
  updatePomodoroSettings: (patch: Partial<PomodoroSettings>) => Promise<PomodoroState>;
  startPomodoro: (input: StartPomodoroInput) => Promise<PomodoroState>;
  pausePomodoro: () => Promise<PomodoroState>;
  resumePomodoro: () => Promise<PomodoroState>;
  cancelPomodoro: () => Promise<PomodoroState>;
  completePomodoro: () => Promise<PomodoroState>;
  onPomodoroOverlayUpdate: (
    callback: (payload: { remainingMs: number; kind: PomodoroSessionKind; status: 'running' | 'paused' } | null) => void,
  ) => void;
  offPomodoroOverlayUpdate: () => void;

  // Screen Explainer
  explainScreen: () => Promise<ExplainResult>;
  explainScreenFollowUp: (question: string, historyJson?: string) => Promise<ExplainResult>;

  // Quick Word Explainer
  explainWord: () => Promise<void>;

  // Water reminder
  applyWaterReminder: () => Promise<boolean>;

  // Screen capture
  captureScreen: () => Promise<string | null>;
  getScreenCapturePermission: () => Promise<'granted' | 'denied' | 'not-determined' | 'restricted'>;
  checkAccessibilityPermission: (prompt?: boolean) => Promise<boolean>;

  // AI / ClawBot
  sendToClawbot: (message: string, includeScreen?: boolean) => Promise<unknown>;
  startClawbotStream: (message: string, includeScreen?: boolean) => Promise<{ requestId?: string; error?: string }>;
  getClawbotStatus: () => Promise<{ connected: boolean; error: string | null; gatewayUrl: string }>;
  onConnectionStatusChange: (callback: (status: { connected: boolean; error: string | null; gatewayUrl: string }) => void) => void;
  onClawbotStreamChunk: (callback: (data: { requestId: string; delta: string; text: string }) => void) => void;
  onClawbotStreamEnd: (callback: (data: { requestId: string; response: unknown }) => void) => void;
  onClawbotStreamError: (callback: (data: { requestId: string; error: string }) => void) => void;
  validateGateway: (
    url: string,
    token: string,
    provider?: ClawBotProvider,
    model?: string,
  ) => Promise<{ success: boolean; error?: string }>;

  // Clipboard
  copyToClipboard: (text: string) => Promise<boolean>;

  // Pet actions
  executePetAction: (action: { type: string; value?: string; x?: number; y?: number; duration?: number }) => Promise<void>;
  movePetTo: (x: number, y: number, duration?: number) => Promise<void>;
  movePetToCursor: () => Promise<void>;
  getCursorPosition: () => Promise<{ x: number; y: number }>;
  getPetPosition: () => Promise<[number, number]>;
  petClicked: () => void;
  showPetContextMenu: (x: number, y: number) => void;
  hidePetContextMenu: () => void;
  petContextMenuAction: (action: string) => void;

  // Pet event listeners
  onPetMoving: (callback: (data: { moving: boolean; direction?: 'left' | 'right' }) => void) => void;
  onClawbotMood: (callback: (data: unknown) => void) => void;
  onClawbotSuggestion: (callback: (data: unknown) => void) => void;
  onActivityEvent: (callback: (event: unknown) => void) => void;
  onChatPopup: (callback: (data: unknown) => void) => void;
  onPetCameraSnap: (callback: (data: { captureAtMs: number; durationMs: number; flashDurationMs: number }) => void) => void;
  onIdleBehavior: (callback: (data: { type: string; direction?: string }) => void) => void;
  onPetTransparentSleepChanged: (callback: (enabled: boolean) => void) => void;
  onDevShowPetModeOverlayChanged: (callback: (enabled: boolean) => void) => void;
  onPetAppearanceChanged: (callback: (appearanceId: string) => void) => void;
  removeAllListeners: () => void;
}

interface Window {
  ayati: AyatiAPI;
}

import { contextBridge, ipcRenderer } from 'electron';
import type { ClawBotProvider } from './ai-providers';
import type { PomodoroPetOverlayPayload } from '../shared/pomodoro-client';

contextBridge.exposeInMainWorld('ayati', {
  // ── Window controls ──────────────────────────────────────────────────────
  toggleAssistant: () => ipcRenderer.send('toggle-assistant'),
  openAssistant: () => ipcRenderer.send('open-assistant'),
  closeAssistant: () => ipcRenderer.send('close-assistant'),
  forcePetSleep: () => ipcRenderer.send('force-pet-sleep'),
  toggleExplainer: () => ipcRenderer.send('toggle-explainer'),
  closeScreenshotQuestion: () => ipcRenderer.send('close-screenshot-question'),

  // ── Pet dragging ─────────────────────────────────────────────────────────
  dragPet: (deltaX: number, deltaY: number) => ipcRenderer.send('pet-drag', deltaX, deltaY),
  playPetWakeFlight: () => ipcRenderer.invoke('pet-wake-flight'),

  // ── Pet chat ─────────────────────────────────────────────────────────────
  showPetChat: (message: { id: string; text: string; quickReplies?: string[]; footerText?: string }) =>
    ipcRenderer.send('show-pet-chat', message),
  hidePetChat: () => ipcRenderer.send('hide-pet-chat'),
  resizePetChat: (width: number, height: number) => ipcRenderer.send('resize-pet-chat', width, height),
  petChatInteracted: () => ipcRenderer.send('pet-chat-interacted'),
  setPetChatAudioPlaying: (isPlaying: boolean) => ipcRenderer.send('pet-chat-audio-playing', isPlaying),
  onPetChatMessage: (callback: (message: { id: string; text: string; quickReplies?: string[]; footerText?: string }) => void) => {
    ipcRenderer.on('chat-message', (_event, message) => callback(message));
  },
  petChatReply: (reply: string) => ipcRenderer.send('pet-chat-reply', reply),
  onPetChatReply: (callback: (reply: string) => void) => {
    ipcRenderer.on('pet-chat-reply', (_event, reply) => callback(reply));
  },

  // ── External ─────────────────────────────────────────────────────────────
  openExternal: (url: string) => ipcRenderer.send('open-external', url),
  openPath: (filePath: string) => ipcRenderer.send('open-path', filePath),

  // ── Settings ─────────────────────────────────────────────────────────────
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSettings: (key: string, value: unknown) => ipcRenderer.invoke('update-settings', key, value),
  beginHotkeyCapture: () => ipcRenderer.invoke('hotkeys-begin-capture'),
  endHotkeyCapture: () => ipcRenderer.invoke('hotkeys-end-capture'),

  // ── Prayer times ─────────────────────────────────────────────────────────
  getPrayerSettings: () => ipcRenderer.invoke('prayer-settings-get'),
  updatePrayerSettings: (patch: unknown) => ipcRenderer.invoke('prayer-settings-update', patch),
  getPrayerTimes: () => ipcRenderer.invoke('prayer-times-get'),
  refreshPrayerTimes: () => ipcRenderer.invoke('prayer-times-refresh'),

  // ── Todos ─────────────────────────────────────────────────────────────────
  getTodos: () => ipcRenderer.invoke('todo-list'),
  onTodosUpdated: (callback: (todos: unknown[]) => void) => {
    ipcRenderer.on('todos-updated', (_event, todos) => callback(todos as unknown[]));
  },
  updateTodoSettings: (patch: unknown) => ipcRenderer.invoke('todo-settings-update', patch),
  createTodo: (input: unknown) => ipcRenderer.invoke('todo-create', input),
  updateTodo: (todoId: string, patch: unknown) => ipcRenderer.invoke('todo-update', todoId, patch),
  completeTodo: (todoId: string, completed: boolean) => ipcRenderer.invoke('todo-complete', todoId, completed),
  deleteTodo: (todoId: string) => ipcRenderer.invoke('todo-delete', todoId),

  // ── Pomodoro ──────────────────────────────────────────────────────────────
  getPomodoroState: () => ipcRenderer.invoke('pomodoro-state-get'),
  updatePomodoroSettings: (patch: unknown) => ipcRenderer.invoke('pomodoro-settings-update', patch),
  startPomodoro: (input: { kind: string; durationMinutes?: number; todoId?: string | null }) =>
    ipcRenderer.invoke('pomodoro-start', input),
  pausePomodoro: () => ipcRenderer.invoke('pomodoro-pause'),
  resumePomodoro: () => ipcRenderer.invoke('pomodoro-resume'),
  cancelPomodoro: () => ipcRenderer.invoke('pomodoro-cancel'),
  completePomodoro: () => ipcRenderer.invoke('pomodoro-complete'),
  onPomodoroOverlayUpdate: (callback: (payload: PomodoroPetOverlayPayload | null) => void) => {
    ipcRenderer.on('pomodoro-overlay-update', (_event, payload: unknown) => {
      callback(payload as PomodoroPetOverlayPayload | null);
    });
  },
  offPomodoroOverlayUpdate: () => {
    ipcRenderer.removeAllListeners('pomodoro-overlay-update');
  },

  // ── Screen Explainer ──────────────────────────────────────────────────────
  explainScreen: () => ipcRenderer.invoke('explain-screen'),
  explainScreenFollowUp: (question: string, historyJson?: string) =>
    ipcRenderer.invoke('explain-screen-follow-up', question, historyJson),

  // ── Quick Word Explainer ──────────────────────────────────────────────────
  explainWord: () => ipcRenderer.invoke('explain-word'),

  // ── Water Reminder ────────────────────────────────────────────────────────
  applyWaterReminder: () => ipcRenderer.invoke('apply-water-reminder'),

  // ── Screen capture ────────────────────────────────────────────────────────
  captureScreen: () => ipcRenderer.invoke('capture-screen'),
  getScreenCapturePermission: () => ipcRenderer.invoke('get-screen-capture-permission'),
  checkAccessibilityPermission: (prompt?: boolean) => ipcRenderer.invoke('check-accessibility-permission', prompt),

  // ── AI / ClawBot ──────────────────────────────────────────────────────────
  sendToClawbot: (message: string, includeScreen?: boolean) =>
    ipcRenderer.invoke('send-to-clawbot', message, includeScreen),
  startClawbotStream: (message: string, includeScreen?: boolean) =>
    ipcRenderer.invoke('start-clawbot-stream', message, includeScreen),
  getClawbotStatus: () => ipcRenderer.invoke('clawbot-status'),
  onConnectionStatusChange: (callback: (status: { connected: boolean; error: string | null; gatewayUrl: string }) => void) => {
    ipcRenderer.on('clawbot-connection-changed', (_event, status) => callback(status));
  },
  onClawbotStreamChunk: (callback: (data: { requestId: string; delta: string; text: string }) => void) => {
    ipcRenderer.on('clawbot-stream-chunk', (_event, data) => callback(data));
  },
  onClawbotStreamEnd: (callback: (data: { requestId: string; response: unknown }) => void) => {
    ipcRenderer.on('clawbot-stream-end', (_event, data) => callback(data));
  },
  onClawbotStreamError: (callback: (data: { requestId: string; error: string }) => void) => {
    ipcRenderer.on('clawbot-stream-error', (_event, data) => callback(data));
  },
  validateGateway: (url: string, token: string, provider?: ClawBotProvider, model?: string) =>
    ipcRenderer.invoke('validate-gateway', url, token, provider, model),

  // ── Clipboard ─────────────────────────────────────────────────────────────
  copyToClipboard: (text: string) => ipcRenderer.invoke('copy-to-clipboard', text),

  // ── Pet actions ───────────────────────────────────────────────────────────
  executePetAction: (action: { type: string; value?: string; x?: number; y?: number; duration?: number }) =>
    ipcRenderer.invoke('execute-pet-action', action),
  movePetTo: (x: number, y: number, duration?: number) =>
    ipcRenderer.invoke('move-pet-to', x, y, duration),
  movePetToCursor: () => ipcRenderer.invoke('move-pet-to-cursor'),
  getCursorPosition: () => ipcRenderer.invoke('get-cursor-position'),
  getPetPosition: () => ipcRenderer.invoke('get-pet-position'),
  petClicked: () => ipcRenderer.send('pet-clicked'),
  showPetContextMenu: (x: number, y: number) => ipcRenderer.send('show-pet-context-menu', { x, y }),
  hidePetContextMenu: () => ipcRenderer.send('hide-pet-context-menu'),
  petContextMenuAction: (action: string) => ipcRenderer.send('pet-context-menu-action', action),

  // ── Pet event listeners (main → pet window) ─────────────────────────────────
  onPetMoving: (callback: (data: { moving: boolean; direction?: string }) => void) => {
    ipcRenderer.on('pet-moving', (_event, data) => callback(data));
  },
  onClawbotMood: (callback: (data: unknown) => void) => {
    ipcRenderer.on('clawbot-mood', (_event, data) => callback(data));
  },
  onClawbotSuggestion: (callback: (data: unknown) => void) => {
    ipcRenderer.on('clawbot-suggestion', (_event, data) => callback(data));
  },
  onActivityEvent: (callback: (event: unknown) => void) => {
    ipcRenderer.on('activity-event', (_event, data) => callback(data));
  },
  onChatPopup: (callback: (data: unknown) => void) => {
    ipcRenderer.on('chat-popup', (_event, data) => callback(data));
  },
  onPetCameraSnap: (callback: (data: { captureAtMs: number; durationMs: number; flashDurationMs: number }) => void) => {
    ipcRenderer.on('pet-camera-snap', (_event, data) => callback(data));
  },
  onIdleBehavior: (callback: (data: { type: string; direction?: string }) => void) => {
    ipcRenderer.on('idle-behavior', (_event, data) => callback(data));
  },
  onPetTransparentSleepChanged: (callback: (enabled: boolean) => void) => {
    ipcRenderer.on('pet-transparent-sleep-changed', (_event, enabled) => callback(Boolean(enabled)));
  },
  onDevShowPetModeOverlayChanged: (callback: (enabled: boolean) => void) => {
    ipcRenderer.on('dev-show-pet-mode-overlay-changed', (_event, enabled) => callback(Boolean(enabled)));
  },
  onPetAppearanceChanged: (callback: (appearanceId: string) => void) => {
    ipcRenderer.on('pet-appearance-changed', (_event, id) => callback(String(id)));
  },
  removeAllListeners: () => {
    const channels = [
      'pet-moving', 'clawbot-mood', 'clawbot-suggestion', 'activity-event',
      'chat-popup', 'pet-camera-snap', 'idle-behavior', 'pet-transparent-sleep-changed',
      'dev-show-pet-mode-overlay-changed', 'pet-appearance-changed', 'chat-message', 'pet-chat-reply',
    ];
    for (const channel of channels) ipcRenderer.removeAllListeners(channel);
  },
});

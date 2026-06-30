import Store from 'electron-store';
import {
  DEFAULT_AI_PROVIDER,
  DEFAULT_OPENROUTER_BASE_URL,
  DEFAULT_OPENROUTER_MODEL,
  getDefaultOpenRouterToken,
} from './ai-provider-defaults';
import { DEFAULT_HOTKEYS } from './hotkeys';
import type { ClawBotProvider } from './ai-providers';
import type { AppState } from './types';

const LEGACY_OPENCLAW_BASE_URL = 'http://127.0.0.1:18789';
const PREVIOUS_OPENROUTER_DEFAULT_MODELS = new Set(['minimax/minimax-m2.5:free']);

export interface WaterReminderSettings {
  enabled: boolean;
  intervalMinutes: number;
}

interface StoreSchema {
  clawbot: {
    url: string;
    token: string;
    provider: ClawBotProvider;
    model: string;
  };
  pet: {
    position: { x: number; y: number } | null;
    mood: string;
    attentionSeeker: boolean;
    transparentWhenSleeping: boolean;
    appearanceId: string;
  };
  screenCapture: {
    enabled: boolean;
  };
  hotkeys: {
    openChat: string;
    captureScreen: string;
    openAssistant: string;
    explainScreen: string;
    explainWord: string;
  };
  waterReminder: WaterReminderSettings;
  firstRun: boolean;
  dev: {
    windowBorders: boolean;
    showPetModeOverlay: boolean;
  };
  appState: AppState;
}

interface StoreAccessor {
  get: (key: string) => unknown;
  set: (key: string, value: unknown) => void;
}

export function createDefaultStoreSchema(): StoreSchema {
  return {
    clawbot: {
      url: DEFAULT_OPENROUTER_BASE_URL,
      token: '',
      provider: DEFAULT_AI_PROVIDER,
      model: DEFAULT_OPENROUTER_MODEL,
    },
    pet: {
      position: null,
      mood: 'idle',
      attentionSeeker: true,
      transparentWhenSleeping: false,
      appearanceId: 'ayah',
    },
    screenCapture: {
      enabled: false,
    },
    hotkeys: {
      openChat: DEFAULT_HOTKEYS.openChat,
      captureScreen: DEFAULT_HOTKEYS.captureScreen,
      openAssistant: DEFAULT_HOTKEYS.openAssistant,
      explainScreen: DEFAULT_HOTKEYS.explainScreen,
      explainWord: DEFAULT_HOTKEYS.explainWord,
    },
    waterReminder: {
      enabled: false,
      intervalMinutes: 30,
    },
    firstRun: true,
    dev: {
      windowBorders: false,
      showPetModeOverlay: false,
    },
    appState: {
      prayer: {
        settings: {
          enabled: false,
          city: 'London',
          country: 'UK',
          method: 2,
          school: 0,
          reminderLeadMinutes: 5,
          quietMinutesAfterPrayer: 0,
          hasSavedSettings: false,
          use24h: false,
        },
        today: null,
        tomorrow: null,
        sentReminderKeys: [],
      },
      todos: {
        settings: { purgeCompletedAfterDays: 7, petRemindersEnabled: true },
        items: [],
        sentReminderIds: [],
      },
      pomodoro: {
        settings: { focusMinutes: 25, breakMinutes: 5, petRemindersEnabled: true },
        activeSession: null,
        completedFocusCount: 0,
        history: [],
        sentCompletionIds: [],
      },
    },
  };
}

export function migrateLegacyClawBotDefaults(store: StoreAccessor): void {
  const clawbotUrl = store.get('clawbot.url');
  const clawbotProvider = store.get('clawbot.provider');
  const clawbotModel = store.get('clawbot.model');
  const hasLegacyBaseUrl = clawbotUrl === LEGACY_OPENCLAW_BASE_URL;
  const hasLegacyProvider = clawbotProvider === 'openclaw';
  const hasPriorOpenRouterDefaults =
    clawbotProvider === 'openai-compatible' &&
    clawbotUrl === DEFAULT_OPENROUTER_BASE_URL &&
    (clawbotModel === DEFAULT_OPENROUTER_MODEL ||
      PREVIOUS_OPENROUTER_DEFAULT_MODELS.has(String(clawbotModel)));
  const hasPreviousOpenRouterDefaultModel =
    clawbotProvider === DEFAULT_AI_PROVIDER &&
    clawbotUrl === DEFAULT_OPENROUTER_BASE_URL &&
    PREVIOUS_OPENROUTER_DEFAULT_MODELS.has(String(clawbotModel));

  if (hasPreviousOpenRouterDefaultModel) {
    store.set('clawbot.model', DEFAULT_OPENROUTER_MODEL);
    return;
  }

  if (!hasLegacyBaseUrl && !hasLegacyProvider && !hasPriorOpenRouterDefaults) {
    return;
  }

  store.set('clawbot.url', DEFAULT_OPENROUTER_BASE_URL);
  store.set('clawbot.token', getDefaultOpenRouterToken());
  store.set('clawbot.provider', DEFAULT_AI_PROVIDER);
  store.set('clawbot.model', DEFAULT_OPENROUTER_MODEL);
}

export function createStore(): Store<StoreSchema> {
  const store = new Store<StoreSchema>({
    defaults: createDefaultStoreSchema(),
    name: 'studybuddy-config',
  });

  migrateLegacyClawBotDefaults(store);
  return store;
}

export type { StoreSchema };

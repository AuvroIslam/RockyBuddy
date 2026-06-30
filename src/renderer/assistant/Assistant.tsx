import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { format } from 'date-fns';
import { SmartDatePicker } from '@/components/ui/smart-date-picker';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import AnimatedTabs from '@/components/smoothui/animated-tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';

import { HotkeyInput } from '../components/HotkeyInput';
import { SettingsSection } from '../components/SettingsSection';
import { AiProviderSettingsFields } from '../components/AiProviderSettingsFields';
import { getAiProviderConfig, type ClawBotProvider } from '../aiProviderDefaults';
import { PET_APPEARANCE_IDS, PET_APPEARANCE_LABELS, normalizePetAppearanceId } from '../../shared/pet-appearance';
import { APP_DISPLAY_NAME } from '../../shared/app-branding';
import { getClientPomodoroRemainingMs } from '../../shared/pomodoro-client';
import { getNextPrayer } from '../../shared/prayer-schedule';

type Tab = 'focus' | 'reminders' | 'settings';
type TodoPriority = 'high' | 'medium' | 'low' | 'none';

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

interface PrayerTimeEntry {
  name: string;
  label: string;
  time: string;
  at: number;
  isReminderEnabled: boolean;
}

interface PrayerDay {
  date: string;
  prayers: PrayerTimeEntry[];
  error?: string;
}

interface PomodoroState {
  settings: { focusMinutes: number; breakMinutes: number; petRemindersEnabled: boolean };
  activeSession: {
    id: string;
    kind: 'focus' | 'break';
    status: 'running' | 'paused' | 'completed' | 'cancelled';
    startedAt: number;
    pausedAt: number | null;
    accumulatedPausedMs: number;
    durationMinutes: number;
    todoId: string | null;
    completedAt: number | null;
  } | null;
  completedFocusCount: number;
  history: Array<{ id: string; kind: string; startedAt: number; completedAt: number; durationMinutes: number }>;
  remainingMs?: number | null;
}

const PRAYER_LOCATION_PRESETS = [
  { country: 'United Kingdom', cities: ['London', 'Birmingham', 'Manchester', 'Glasgow', 'Leeds', 'Liverpool', 'Newcastle upon Tyne', 'Sheffield', 'Bristol', 'Belfast', 'Leicester', 'Edinburgh', 'Brighton', 'Cardiff', 'Nottingham'] },
  { country: 'United States', cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Jacksonville', 'Austin', 'San Francisco', 'Seattle', 'Denver'] },
  { country: 'Canada', cities: ['Toronto', 'Montreal', 'Calgary', 'Ottawa', 'Edmonton', 'Winnipeg', 'Vancouver', 'Brampton', 'Hamilton', 'Surrey', 'Quebec City', 'Halifax'] },
  { country: 'United Arab Emirates', cities: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Al Ain', 'Ajman'] },
  { country: 'Saudi Arabia', cities: ['Riyadh', 'Jeddah', 'Makkah', 'Madinah', 'Dammam'] },
  { country: 'Malaysia', cities: ['Kuala Lumpur', 'George Town', 'Ipoh', 'Shah Alam', 'Petaling Jaya', 'Johor Bahru'] },
  { country: 'Indonesia', cities: ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Semarang', 'Makassar'] },
  { country: 'Pakistan', cities: ['Karachi', 'Lahore', 'Faisalabad', 'Rawalpindi', 'Islamabad', 'Quetta', 'Peshawar'] },
  { country: 'Bangladesh', cities: ['Dhaka', 'Chittagong', 'Sylhet', 'Rajshahi', 'Khulna'] },
  { country: 'Turkey', cities: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Adana'] },
] as const;

const PRAYER_CALCULATION_METHODS = [
  { id: 15, label: 'Moonsighting Committee Worldwide' },
  { id: 3, label: 'Muslim World League' },
  { id: 2, label: 'Islamic Society of North America (ISNA)' },
  { id: 4, label: 'Umm Al-Qura University, Makkah' },
  { id: 17, label: 'JAKIM (Malaysia)' },
  { id: 11, label: 'Singapore' },
  { id: 1, label: 'University of Islamic Sciences, Karachi' },
  { id: 5, label: 'Egyptian General Authority of Survey' },
  { id: 7, label: 'Institute of Geophysics, University of Tehran' },
  { id: 19, label: 'Algeria' },
] as const;

function formatPrayerTime(time: string, use24h: boolean): string {
  if (use24h) return time;
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${period}`;
}

function formatCountdown(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '-0:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `-${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `-${m}:${String(s).padStart(2, '0')}`;
}

function normalizeTodos(value: unknown): TodoItem[] {
  return Array.isArray(value) ? (value as TodoItem[]) : [];
}

function formatTodoDate(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  try { return format(value, 'MMM d'); } catch { return null; }
}

function getPriorityColor(priority: TodoPriority): string {
  if (priority === 'high') return 'text-red-400';
  if (priority === 'medium') return 'text-amber-400';
  if (priority === 'low') return 'text-blue-400';
  return 'text-neutral-500';
}

export const Assistant: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('focus');
  const [settings, setSettings] = useState<Record<string, unknown>>({});

  // Prayer state
  const [prayerDay, setPrayerDay] = useState<PrayerDay | null>(null);
  const [prayerTomorrow, setPrayerTomorrow] = useState<PrayerDay | null>(null);
  const [prayerDraft, setPrayerDraft] = useState<PrayerSettings | null>(null);

  // Water reminder state
  const [waterEnabled, setWaterEnabled] = useState(false);
  const [waterInterval, setWaterInterval] = useState(30);

  // Todo state
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoNotes, setTodoNotes] = useState('');
  const [todoPriority, setTodoPriority] = useState<TodoPriority>('none');
  const [todoDueDate, setTodoDueDate] = useState<Date | undefined>();
  const [todoReminderDate, setTodoReminderDate] = useState<Date | undefined>();
  const [showAddTodo, setShowAddTodo] = useState(false);

  // Pomodoro state
  const [pomodoroState, setPomodoroState] = useState<PomodoroState | null>(null);
  const [pomodoroFocusDraft, setPomodoroFocusDraft] = useState('25');
  const [pomodoroBreakDraft, setPomodoroBreakDraft] = useState('5');
  const [pomodoroUiTick, setPomodoroUiTick] = useState(0);
  const [selectedFocusTodoId, setSelectedFocusTodoId] = useState('');

  // Settings state — AI connection test
  const [aiTestStatus, setAiTestStatus] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [aiTestMessage, setAiTestMessage] = useState('');

  // ── Init ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    void window.ayati.getSettings().then((s) => {
      const storeSettings = s as Record<string, unknown>;
      setSettings(storeSettings);
      const water = storeSettings.waterReminder as { enabled?: boolean; intervalMinutes?: number } | undefined;
      setWaterEnabled(Boolean(water?.enabled));
      setWaterInterval(typeof water?.intervalMinutes === 'number' ? water.intervalMinutes : 30);
    });
    void window.ayati.getPrayerSettings().then((s) => {
      const ps = s as PrayerSettings;
      setPrayerDraft(ps);
    });
    void window.ayati.getPrayerTimes().then((payload) => {
      const p = payload as { today?: PrayerDay | null; tomorrow?: PrayerDay | null } | null;
      setPrayerDay(p?.today ?? null);
      setPrayerTomorrow(p?.tomorrow ?? null);
    });
    void window.ayati.getTodos().then((t) => setTodos(normalizeTodos(t)));
    void window.ayati.getPomodoroState().then((s) => {
      const ps = s as PomodoroState;
      setPomodoroState(ps);
      setPomodoroFocusDraft(String(ps.settings.focusMinutes));
      setPomodoroBreakDraft(String(ps.settings.breakMinutes));
    });

    window.ayati.onTodosUpdated((t) => setTodos(normalizeTodos(t)));

    // Tab switch from main process
    window.ayati.onPomodoroOverlayUpdate(() => {
      void window.ayati.getPomodoroState().then((s) => setPomodoroState(s as PomodoroState));
    });

    const ipcRenderer = (window as unknown as { electron?: { ipcRenderer?: { on: (channel: string, cb: () => void) => void } } }).electron?.ipcRenderer;
    ipcRenderer?.on('switch-to-focus', () => setActiveTab('focus'));
    ipcRenderer?.on('switch-to-prayers', () => setActiveTab('reminders'));
    ipcRenderer?.on('switch-to-todos', () => setActiveTab('focus'));
    ipcRenderer?.on('switch-to-settings', () => setActiveTab('settings'));
  }, []);

  // Pomodoro tick
  useEffect(() => {
    if (!pomodoroState?.activeSession || pomodoroState.activeSession.status !== 'running') return;
    const timer = setInterval(() => setPomodoroUiTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [pomodoroState?.activeSession?.status]);

  // ── Prayer ───────────────────────────────────────────────────────────────

  const savePrayerSettings = useCallback(async () => {
    if (!prayerDraft) return;
    const updated = await window.ayati.updatePrayerSettings(prayerDraft);
    setPrayerDraft(updated as PrayerSettings);
    const times = await window.ayati.refreshPrayerTimes();
    const p = times as { today?: PrayerDay | null; tomorrow?: PrayerDay | null } | null;
    setPrayerDay(p?.today ?? null);
    setPrayerTomorrow(p?.tomorrow ?? null);
  }, [prayerDraft]);

  const nextPrayer = useMemo(() => {
    if (!prayerDay) return null;
    return getNextPrayer(prayerDay as Parameters<typeof getNextPrayer>[0], Date.now(), prayerTomorrow as Parameters<typeof getNextPrayer>[2]);
  }, [prayerDay, prayerTomorrow, pomodoroUiTick]);

  // ── Water Reminder ───────────────────────────────────────────────────────

  const updateWaterReminder = useCallback(async (enabled: boolean, intervalMinutes: number) => {
    setWaterEnabled(enabled);
    setWaterInterval(intervalMinutes);
    await window.ayati.updateSettings('waterReminder', { enabled, intervalMinutes });
    void window.ayati.applyWaterReminder?.();
  }, []);

  // ── Todos ────────────────────────────────────────────────────────────────

  const createTodo = useCallback(async () => {
    if (!todoTitle.trim()) return;
    await window.ayati.createTodo({
      title: todoTitle,
      notes: todoNotes,
      priority: todoPriority,
      dueAt: todoDueDate ? todoDueDate.getTime() : null,
      reminderAt: todoReminderDate ? todoReminderDate.getTime() : null,
    });
    setTodoTitle('');
    setTodoNotes('');
    setTodoPriority('none');
    setTodoDueDate(undefined);
    setTodoReminderDate(undefined);
    setShowAddTodo(false);
  }, [todoTitle, todoNotes, todoPriority, todoDueDate, todoReminderDate]);

  // ── Pomodoro ─────────────────────────────────────────────────────────────

  const startPomodoro = useCallback(async (kind: 'focus' | 'break') => {
    const focusMinutes = parseInt(pomodoroFocusDraft) || 25;
    const breakMinutes = parseInt(pomodoroBreakDraft) || 5;
    if (pomodoroState) {
      await window.ayati.updatePomodoroSettings({ focusMinutes, breakMinutes });
    }
    const result = await window.ayati.startPomodoro({
      kind,
      todoId: kind === 'focus' && selectedFocusTodoId ? selectedFocusTodoId : null,
    });
    setPomodoroState(result as PomodoroState);
  }, [pomodoroFocusDraft, pomodoroBreakDraft, selectedFocusTodoId, pomodoroState]);

  const remainingMs = useMemo(() => {
    if (!pomodoroState) return null;
    return getClientPomodoroRemainingMs(pomodoroState as Parameters<typeof getClientPomodoroRemainingMs>[0], Date.now());
  }, [pomodoroState, pomodoroUiTick]);

  const activePomodoroSession = pomodoroState?.activeSession;
  const isSessionActive = activePomodoroSession?.status === 'running' || activePomodoroSession?.status === 'paused';

  // ── Settings ─────────────────────────────────────────────────────────────

  const updateSetting = useCallback(async (key: string, value: unknown) => {
    const updated = await window.ayati.updateSettings(key, value);
    setSettings(updated as Record<string, unknown>);
  }, []);

  const selectedPetAppearanceId = normalizePetAppearanceId(
    (settings.pet as { appearanceId?: unknown } | undefined)?.appearanceId,
  );

  const clawbotSettings = settings.clawbot as { url?: string; token?: string; provider?: string; model?: string } | undefined;
  const currentProvider = (clawbotSettings?.provider ?? 'openrouter') as ClawBotProvider;

  // When the provider changes, reset base URL + model to that provider's defaults.
  const handleProviderChange = useCallback(async (provider: ClawBotProvider) => {
    const config = getAiProviderConfig(provider);
    await window.ayati.updateSettings('clawbot.provider', provider);
    await window.ayati.updateSettings('clawbot.url', config.baseUrl);
    const updated = await window.ayati.updateSettings('clawbot.model', config.defaultModel);
    setSettings(updated as Record<string, unknown>);
    setAiTestStatus('idle');
    setAiTestMessage('');
  }, []);

  const testAiConnection = useCallback(async () => {
    setAiTestStatus('testing');
    setAiTestMessage('');
    try {
      const result = await window.ayati.validateGateway(
        String(clawbotSettings?.url ?? ''),
        String(clawbotSettings?.token ?? ''),
        currentProvider,
        String(clawbotSettings?.model ?? ''),
      );
      if (result.success) {
        setAiTestStatus('ok');
        setAiTestMessage('Connected — AI features are ready.');
      } else {
        setAiTestStatus('fail');
        setAiTestMessage(result.error ?? 'Connection failed.');
      }
    } catch (err) {
      setAiTestStatus('fail');
      setAiTestMessage(err instanceof Error ? err.message : 'Connection failed.');
    }
  }, [clawbotSettings?.url, clawbotSettings?.token, clawbotSettings?.model, currentProvider]);

  // ── Render ───────────────────────────────────────────────────────────────

  const tabs = [
    { id: 'focus' as Tab, label: 'Focus' },
    { id: 'reminders' as Tab, label: 'Reminders' },
    { id: 'settings' as Tab, label: 'Settings' },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-[#0f1117] text-white font-sans select-none overflow-hidden" data-window-drag>
      {/* Title bar */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2 border-b border-white/8">
        <span className="text-sm font-semibold text-neutral-200">{APP_DISPLAY_NAME}</span>
        <button onClick={() => window.ayati.closeAssistant()} className="text-neutral-500 hover:text-neutral-200 transition-colors text-lg leading-none">✕</button>
      </div>

      {/* Tabs */}
      <div className="shrink-0 px-3 pt-2">
        <AnimatedTabs
          tabs={tabs.map((t) => ({ id: t.id, label: t.label }))}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as Tab)}
        />
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">

        {/* ── FOCUS TAB ── */}
        {activeTab === 'focus' && (
          <>
            {/* Pomodoro Timer */}
            <section>
              <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Focus Session</h3>
              {isSessionActive && activePomodoroSession ? (
                <div className="rounded-xl bg-white/4 border border-white/8 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-neutral-300">
                      {activePomodoroSession.kind === 'focus' ? 'Study Break' : 'Break'}
                    </span>
                    <span className="text-xs text-neutral-500">{activePomodoroSession.status === 'paused' ? 'Paused' : 'Running'}</span>
                  </div>
                  <div className="text-4xl font-mono font-semibold text-center text-[#67E0A3] mb-4">
                    {remainingMs !== null && remainingMs !== undefined ? formatCountdown(remainingMs) : '--:--'}
                  </div>
                  <div className="flex gap-2">
                    {activePomodoroSession.status === 'running' ? (
                      <button onClick={async () => { const r = await window.ayati.pausePomodoro(); setPomodoroState(r as PomodoroState); }} className="flex-1 py-2 rounded-lg text-sm bg-white/8 text-neutral-300 hover:bg-white/12 transition-colors">Pause</button>
                    ) : (
                      <button onClick={async () => { const r = await window.ayati.resumePomodoro(); setPomodoroState(r as PomodoroState); }} className="flex-1 py-2 rounded-lg text-sm bg-[#67E0A3]/20 text-[#67E0A3] hover:bg-[#67E0A3]/30 transition-colors">Resume</button>
                    )}
                    <button onClick={async () => { const r = await window.ayati.cancelPomodoro(); setPomodoroState(r as PomodoroState); }} className="flex-1 py-2 rounded-lg text-sm bg-white/4 text-neutral-500 hover:bg-white/8 hover:text-neutral-300 transition-colors">Stop</button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-white/4 border border-white/8 p-4 space-y-3">
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-xs text-neutral-500 mb-1 block">Focus (min)</label>
                      <Input type="number" min={1} max={240} value={pomodoroFocusDraft} onChange={(e) => setPomodoroFocusDraft(e.target.value)} className="h-8 text-sm" />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-neutral-500 mb-1 block">Break (min)</label>
                      <Input type="number" min={1} max={120} value={pomodoroBreakDraft} onChange={(e) => setPomodoroBreakDraft(e.target.value)} className="h-8 text-sm" />
                    </div>
                  </div>
                  {todos.filter((t) => !t.completedAt).length > 0 && (
                    <Select value={selectedFocusTodoId} onValueChange={setSelectedFocusTodoId}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Link to task (optional)" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">No task</SelectItem>
                        {todos.filter((t) => !t.completedAt).map((t) => (
                          <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => startPomodoro('focus')} className="flex-1 py-2 rounded-lg text-sm font-medium bg-[#67E0A3]/20 text-[#67E0A3] hover:bg-[#67E0A3]/30 transition-colors">Start Focus</button>
                    <button onClick={() => startPomodoro('break')} className="flex-1 py-2 rounded-lg text-sm bg-white/8 text-neutral-300 hover:bg-white/12 transition-colors">Take Break</button>
                  </div>
                </div>
              )}
              {(pomodoroState?.completedFocusCount ?? 0) > 0 && (
                <p className="text-xs text-neutral-500 mt-2 text-center">
                  {pomodoroState?.completedFocusCount} session{pomodoroState?.completedFocusCount !== 1 ? 's' : ''} completed today
                </p>
              )}
            </section>

            {/* Tasks */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Tasks</h3>
                <button onClick={() => setShowAddTodo((v) => !v)} className="text-xs text-[#67E0A3] hover:text-[#67E0A3]/80 transition-colors">
                  {showAddTodo ? 'Cancel' : '+ Add'}
                </button>
              </div>

              {showAddTodo && (
                <div className="rounded-xl bg-white/4 border border-white/8 p-3 mb-3 space-y-2">
                  <Input placeholder="Task title" value={todoTitle} onChange={(e) => setTodoTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void createTodo(); }} className="h-8 text-sm" />
                  <Textarea placeholder="Notes (optional)" value={todoNotes} onChange={(e) => setTodoNotes(e.target.value)} className="text-xs min-h-[60px] resize-none" />
                  <div className="flex gap-2">
                    <Select value={todoPriority} onValueChange={(v) => setTodoPriority(v as TodoPriority)}>
                      <SelectTrigger className="flex-1 h-8 text-xs"><SelectValue placeholder="Priority" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No priority</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <SmartDatePicker placeholder="Due date" value={todoDueDate} onChange={setTodoDueDate} />
                  </div>
                  <button onClick={createTodo} disabled={!todoTitle.trim()} className="w-full py-2 rounded-lg text-sm font-medium bg-[#67E0A3]/20 text-[#67E0A3] hover:bg-[#67E0A3]/30 transition-colors disabled:opacity-40">Add Task</button>
                </div>
              )}

              <div className="space-y-1.5">
                {todos.length === 0 && (
                  <p className="text-xs text-neutral-500 text-center py-4">No tasks yet</p>
                )}
                {todos.map((todo) => (
                  <div key={todo.id} className={cn('flex items-start gap-3 rounded-lg px-3 py-2.5 group', todo.completedAt ? 'opacity-50' : 'bg-white/4 border border-white/6')}>
                    <Checkbox
                      checked={Boolean(todo.completedAt)}
                      onCheckedChange={(checked) => void window.ayati.completeTodo(todo.id, Boolean(checked)).then((t) => setTodos(normalizeTodos(t)))}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm text-neutral-200 truncate', todo.completedAt && 'line-through text-neutral-500')}>{todo.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {todo.priority !== 'none' && (
                          <span className={cn('text-[10px] font-medium uppercase', getPriorityColor(todo.priority))}>{todo.priority}</span>
                        )}
                        {todo.dueAt && <span className="text-[10px] text-neutral-500">{formatTodoDate(todo.dueAt)}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => void window.ayati.deleteTodo(todo.id).then((t) => setTodos(normalizeTodos(t)))}
                      className="opacity-0 group-hover:opacity-100 text-neutral-600 hover:text-red-400 transition-all text-sm"
                    >×</button>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ── REMINDERS TAB ── */}
        {activeTab === 'reminders' && (
          <>
            {/* Prayer Times */}
            <section>
              <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Prayer Times</h3>
              <div className="rounded-xl bg-white/4 border border-white/8 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-300">Enable prayer reminders</span>
                  <Switch
                    checked={Boolean(prayerDraft?.enabled)}
                    onCheckedChange={(v) => setPrayerDraft((d) => d ? { ...d, enabled: v } : null)}
                  />
                </div>

                {prayerDraft?.enabled && (
                  <>
                    {/* Location */}
                    <div className="space-y-2">
                      <Select value={prayerDraft?.country || ''} onValueChange={(v) => setPrayerDraft((d) => d ? { ...d, country: v, city: '' } : null)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Country" /></SelectTrigger>
                        <SelectContent>
                          {PRAYER_LOCATION_PRESETS.map((p) => (
                            <SelectItem key={p.country} value={p.country}>{p.country}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={prayerDraft?.city || ''} onValueChange={(v) => setPrayerDraft((d) => d ? { ...d, city: v } : null)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="City" /></SelectTrigger>
                        <SelectContent>
                          {(PRAYER_LOCATION_PRESETS.find((p) => p.country === prayerDraft?.country)?.cities ?? []).map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Calculation method */}
                    <Select value={String(prayerDraft?.method)} onValueChange={(v) => setPrayerDraft((d) => d ? { ...d, method: parseInt(v) } : null)}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Calculation method" /></SelectTrigger>
                      <SelectContent>
                        {PRAYER_CALCULATION_METHODS.map((m) => (
                          <SelectItem key={m.id} value={String(m.id)}>{m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Lead time */}
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-neutral-400 shrink-0">Remind</label>
                      <Input
                        type="number" min={0} max={120}
                        value={prayerDraft?.reminderLeadMinutes ?? 10}
                        onChange={(e) => setPrayerDraft((d) => d ? { ...d, reminderLeadMinutes: parseInt(e.target.value) || 0 } : null)}
                        className="h-7 w-16 text-xs"
                      />
                      <span className="text-xs text-neutral-400">min before prayer</span>
                    </div>
                  </>
                )}

                <button
                  onClick={savePrayerSettings}
                  className="w-full py-2 rounded-lg text-xs font-medium bg-[#67E0A3]/20 text-[#67E0A3] hover:bg-[#67E0A3]/30 transition-colors"
                >
                  Save & Refresh
                </button>
              </div>

              {/* Prayer times list */}
              {prayerDay && (
                <div className="mt-3 space-y-1">
                  {nextPrayer && (
                    <p className="text-xs text-neutral-500 mb-2 text-center">
                      Next: <span className="text-[#67E0A3]">{nextPrayer.label}</span> at {formatPrayerTime(nextPrayer.time, Boolean(prayerDraft?.use24h))}
                    </p>
                  )}
                  {prayerDay.prayers.filter((p) => p.isReminderEnabled).map((prayer) => (
                    <div key={prayer.name} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/3">
                      <span className="text-sm text-neutral-300">{prayer.label}</span>
                      <span className="text-sm text-neutral-400 font-mono">{formatPrayerTime(prayer.time, Boolean(prayerDraft?.use24h))}</span>
                    </div>
                  ))}
                  {prayerDay.error && (
                    <p className="text-xs text-amber-400 mt-2">{prayerDay.error}</p>
                  )}
                </div>
              )}
            </section>

            {/* Water Reminder */}
            <section>
              <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Water Reminder</h3>
              <div className="rounded-xl bg-white/4 border border-white/8 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-300">Enable water reminders</span>
                  <Switch
                    checked={waterEnabled}
                    onCheckedChange={(v) => void updateWaterReminder(v, waterInterval)}
                  />
                </div>
                {waterEnabled && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-neutral-400 shrink-0">Remind every</label>
                    <Select value={String(waterInterval)} onValueChange={(v) => void updateWaterReminder(waterEnabled, parseInt(v))}>
                      <SelectTrigger className="h-8 text-xs w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[15, 20, 30, 45, 60].map((n) => (
                          <SelectItem key={n} value={String(n)}>{n} min</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ── SETTINGS TAB ── */}
        {activeTab === 'settings' && (
          <>
            {/* Pet Appearance */}
            <SettingsSection title="Pet Appearance">
              <div className="flex flex-wrap gap-2">
                {PET_APPEARANCE_IDS.map((id) => (
                  <button
                    key={id}
                    onClick={() => void updateSetting('pet.appearanceId', id)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                      selectedPetAppearanceId === id
                        ? 'bg-[#67E0A3]/20 text-[#67E0A3] border-[#67E0A3]/40'
                        : 'bg-white/4 text-neutral-400 border-white/8 hover:bg-white/8 hover:text-neutral-200',
                    )}
                  >
                    {PET_APPEARANCE_LABELS[id]}
                  </button>
                ))}
              </div>
            </SettingsSection>

            {/* AI Provider */}
            <SettingsSection title="AI Provider">
              <p className="text-xs text-neutral-500 mb-3">Used for Screen Explainer and Quick Word Explainer. Optional — everything else works without it.</p>
              <AiProviderSettingsFields
                idPrefix="assistant-ai"
                provider={currentProvider}
                baseUrl={String(clawbotSettings?.url ?? '')}
                model={String(clawbotSettings?.model ?? '')}
                apiKey={String(clawbotSettings?.token ?? '')}
                onProviderChange={(p) => void handleProviderChange(p)}
                onBaseUrlChange={(v) => void updateSetting('clawbot.url', v)}
                onModelChange={(v) => void updateSetting('clawbot.model', v)}
                onApiKeyChange={(v) => void updateSetting('clawbot.token', v)}
              />
              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={testAiConnection}
                  disabled={aiTestStatus === 'testing' || !clawbotSettings?.token}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#67E0A3]/20 text-[#67E0A3] hover:bg-[#67E0A3]/30 transition-colors disabled:opacity-40"
                >
                  {aiTestStatus === 'testing' ? 'Testing…' : 'Test connection'}
                </button>
                {aiTestMessage && (
                  <span className={cn('text-xs', aiTestStatus === 'ok' ? 'text-[#67E0A3]' : 'text-amber-400')}>
                    {aiTestMessage}
                  </span>
                )}
              </div>
            </SettingsSection>

            {/* Hotkeys */}
            <SettingsSection title="Keyboard Shortcuts">
              {[
                { label: 'Open Assistant', description: 'Show or hide the assistant panel', storeKey: 'hotkeys.openAssistant', field: 'openAssistant' },
                { label: 'Explain Screen', description: 'Capture and explain what is on screen', storeKey: 'hotkeys.explainScreen', field: 'explainScreen' },
                { label: 'Explain Copied Word', description: 'Explain text from your clipboard', storeKey: 'hotkeys.explainWord', field: 'explainWord' },
              ].map(({ label, description, storeKey, field }) => (
                <HotkeyInput
                  key={storeKey}
                  label={label}
                  description={description}
                  value={String((settings.hotkeys as Record<string, unknown> | undefined)?.[field] ?? '')}
                  onChange={(accelerator) => { if (accelerator) void updateSetting(storeKey, accelerator); }}
                />
              ))}
            </SettingsSection>

            {/* Dev */}
            {import.meta.env.DEV && (
              <SettingsSection title="Developer">
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-sm text-neutral-300">Window borders</span>
                  <Switch
                    checked={Boolean((settings.dev as Record<string, unknown> | undefined)?.windowBorders)}
                    onCheckedChange={(v) => void updateSetting('dev.windowBorders', v)}
                  />
                </div>
              </SettingsSection>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export interface ListPreferences {
  status: 'all' | 'open' | 'done';
  due: boolean;
  tagId: string | null;
  sort?: 'original' | 'date' | 'difficulty';
}
export interface HabiticaPreferences {
  pinnedTaskIds: string[];
  todos: ListPreferences;
  dailys: ListPreferences;
  pomodoro: { workMinutes: number; breakMinutes: number };
}
export type PreferencesPatch = {
  pinnedTaskIds?: string[];
  todos?: Partial<ListPreferences>;
  dailys?: Partial<Omit<ListPreferences, 'sort'>>;
  pomodoro?: Partial<HabiticaPreferences['pomodoro']>;
};
export const defaultPreferences = (): HabiticaPreferences => ({
  pinnedTaskIds: [],
  todos: { status: 'all', due: false, tagId: null, sort: 'original' },
  dailys: { status: 'all', due: true, tagId: null },
  pomodoro: { workMinutes: 25, breakMinutes: 5 },
});
export interface FocusSession {
  id: string;
  taskId: string;
  taskType: 'todo' | 'daily';
  taskName: string;
  phase: 'work' | 'break';
  state: 'running' | 'paused' | 'finished' | 'cancelled';
  plannedSeconds: number;
  elapsedMs: number;
  runningSince: string | null;
  startedAt: string;
  endedAt: string | null;
  version: number;
}
export interface FocusState {
  session: FocusSession | null;
  serverNow: string;
}
export interface FocusSummary {
  date: string;
  timezone: string;
  seconds: number;
  minutes: number;
  sessions: (FocusSession & { seconds: number; totalSeconds: number })[];
}

export interface FocusTaskTime {
  taskId: string;
  taskType: 'todo' | 'daily';
  taskName: string;
  seconds: number;
}
export interface FocusWeekSummary {
  weekStart: string;
  weekEnd: string;
  timezone: string;
  start: string;
  end: string;
  seconds: number;
  days: { date: string; seconds: number }[];
  tasks: FocusTaskTime[];
}
export interface FocusTaskStatistics {
  taskId: string;
  taskType: 'todo' | 'daily';
  taskName: string | null;
  weekStart: string;
  weekEnd: string;
  timezone: string;
  seconds: number;
  totalSeconds: number;
  sessions: (FocusSession & { seconds: number; totalSeconds: number })[];
  nextCursor: string | null;
}

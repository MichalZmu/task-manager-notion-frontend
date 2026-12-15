export interface HabiticaDaily {
  date: string;
  timezone: string;
  daily: {
    done: number;
    remaining: number;
    total: number;
  };
  todos: {
    done: number;
    remaining: number;
    total: number;
  };
}

export interface StatCategory {
  done: number;
  remaining: number;
  total: number;
}

export interface HabiticaStats {
  daily: StatCategory;
  todos: StatCategory;
}

export type HabiticaTaskType = 'habit' | 'daily' | 'todo' | 'reward';
export type HabiticaTaskQueryType = 'todos' | 'dailys';

export interface HabiticaTask {
  id: string;
  type: HabiticaTaskType;
  text: string;
  notes: string;
  tags: string[];
  value: number;
  priority?: number;
  tagNames?: string[];
  tagLabels?: { id: string; name: string }[];

  completed?: boolean;

  isDue?: boolean;
  unsupportedGroupTask?: boolean;

  createdAt?: string | null;
  date?: string | null;
}

export type HabiticaTasksResponse = HabiticaTask[];

export type HabiticaAttribute = 'str' | 'int' | 'per' | 'con';

export interface HabiticaTodoOptions {
  tags: { id: string; name: string }[];
  canSetAttribute: boolean;
  canSetAlias: boolean;
}

export interface HabiticaTodoInput {
  text: string;
  notes?: string;
  priority: number;
  date?: string;
  tags?: string[];
  checklist?: { text: string; completed: boolean }[];
  attribute?: HabiticaAttribute;
  alias?: string;
}

export const HABITICA_DIFFICULTIES = [
  { level: 1, priority: 0.1, label: 'Bardzo łatwe' },
  { level: 2, priority: 1, label: 'Łatwe' },
  { level: 3, priority: 1.5, label: 'Średnie' },
  { level: 4, priority: 2, label: 'Trudne' },
];

export interface SortField {
  property: string;
  direction: 'asc' | 'desc';
}

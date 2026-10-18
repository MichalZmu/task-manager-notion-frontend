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

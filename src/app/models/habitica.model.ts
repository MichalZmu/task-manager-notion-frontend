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

export interface HabiticaTask {
  id: string;
  type: HabiticaTaskType;
  text: string;
  notes: string;
  tags: string[];
  value: number;
  priority?: number;
  tagNames?: string[];

  completed?: boolean;

  isDue?: boolean;

  createdAt?: string | null;
  date?: string | null;
}

export interface CompleteHabiticaTaskResponse {
  task: HabiticaTask;
  alreadyCompleted: boolean;
}

export type HabiticaTasksResponse = HabiticaTask[];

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

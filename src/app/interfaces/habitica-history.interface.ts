export interface HabiticaHistoryItemDto {
  _id: string;
  habiticaId: string;
  text: string;
  type: 'daily' | 'habit' | 'todo';
  direction: 'up' | 'down';
  value: number;
  createdAt: string;
  __v: number;
}

export interface HabiticaHistoryDto {
  count: number;
  nextCursor?: string | null;
  coverage?: HistoryCoverage;
  data: HabiticaHistoryItemDto[];
}

export interface HistoryCoverage {
  firstRecordedAt: string | null;
  complete: false;
  source: 'app';
  note: string;
}
export interface HistorySummary {
  period: { start: string; end: string; timezone: string };
  coverage: HistoryCoverage;
  activeDays: number;
  days: {
    date: string;
    up: number;
    down: number;
    byType: Record<string, number>;
    completedDailies: { id: string; text: string }[];
  }[];
}

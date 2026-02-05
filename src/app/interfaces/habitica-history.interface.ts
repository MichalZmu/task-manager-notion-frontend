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
  count: number,
  data: HabiticaHistoryItemDto[]
}

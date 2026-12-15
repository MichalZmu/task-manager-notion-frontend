import { isAppModuleEnabled } from '../config/app-modules.config';

export const STATISTICS_TILES = [
  { id: 'daily-summary', title: 'Daily w Habitice', module: 'habitica', wide: false },
  { id: 'todo-summary', title: 'Bieżące To Do', module: 'habitica', wide: false },
  { id: 'activity-count', title: 'Akcje w tym tygodniu', module: 'habitica', wide: false },
  { id: 'activity-trend', title: 'Trend aktywności', module: 'habitica', wide: true },
  { id: 'activity-types', title: 'Typy akcji', module: 'habitica', wide: true },
  { id: 'daily-calendar', title: 'Kalendarz Daily', module: 'habitica', wide: true },
  { id: 'focus-report', title: 'Skupienie', module: null, wide: true },
] as const;
export type StatisticsTileId = (typeof STATISTICS_TILES)[number]['id'];
export interface StatisticsLayout {
  version: 1;
  tiles: { id: StatisticsTileId; visible: boolean }[];
}
export const availableStatisticsTiles = () =>
  STATISTICS_TILES.filter((tile) => !tile.module || isAppModuleEnabled(tile.module));
export const defaultStatisticsLayout = (): StatisticsLayout => ({
  version: 1,
  tiles: STATISTICS_TILES.map(({ id }) => ({ id, visible: true })),
});
// Tiles of the removed Notion module may still come from saved layouts.
const RETIRED_STATISTICS_TILE_IDS: readonly string[] = [
  'notion-summary',
  'notion-status',
  'notion-priority',
];
export function normalizeStatisticsLayout(stored: StatisticsLayout): StatisticsLayout {
  const layout = Array.isArray(stored?.tiles)
    ? {
        ...stored,
        tiles: stored.tiles.filter((tile) => !RETIRED_STATISTICS_TILE_IDS.includes(tile.id)),
      }
    : stored;
  if (
    layout?.version !== 1 ||
    !Array.isArray(layout.tiles) ||
    layout.tiles.length > STATISTICS_TILES.length ||
    layout.tiles.some(
      (tile) =>
        !STATISTICS_TILES.some((item) => item.id === tile.id) || typeof tile.visible !== 'boolean',
    ) ||
    new Set(layout.tiles.map((tile) => tile.id)).size !== layout.tiles.length
  )
    throw new Error('Nieprawidłowy układ statystyk.');
  return {
    version: 1,
    tiles: [
      ...layout.tiles.map((tile) => ({ ...tile })),
      ...STATISTICS_TILES.filter((tile) => !layout.tiles.some((item) => item.id === tile.id)).map(
        ({ id }) => ({ id, visible: false }),
      ),
    ],
  };
}

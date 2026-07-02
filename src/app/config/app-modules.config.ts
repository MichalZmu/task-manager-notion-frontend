export type AppModuleKey = 'habitica' | 'notion';

export interface AppModuleConfig {
  enabled: boolean;
  defaultRoute: string;
}

export const APP_MODULES: Record<AppModuleKey, AppModuleConfig> = {
  habitica: {
    enabled: true,
    defaultRoute: 'habitica-tasks',
  },
  notion: {
    enabled: false,
    defaultRoute: 'tasks',
  },
} as const;

export const DEFAULT_APP_ROUTE =
  (APP_MODULES.habitica.enabled && APP_MODULES.habitica.defaultRoute) ||
  (APP_MODULES.notion.enabled && APP_MODULES.notion.defaultRoute) ||
  'settings';

export function isAppModuleEnabled(module: AppModuleKey): boolean {
  return APP_MODULES[module].enabled;
}

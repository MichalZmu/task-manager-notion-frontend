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

export function defaultAppRoute(): string {
  return (
    (APP_MODULES.habitica.enabled && APP_MODULES.habitica.defaultRoute) ||
    (APP_MODULES.notion.enabled && APP_MODULES.notion.defaultRoute) ||
    'settings'
  );
}
export const DEFAULT_APP_ROUTE = defaultAppRoute();

export function isAppModuleEnabled(module: AppModuleKey): boolean {
  return APP_MODULES[module].enabled;
}

import { InjectionToken } from '@angular/core';

export const APP_ROUTE_PREFIX = new InjectionToken<string>('APP_ROUTE_PREFIX', {
  providedIn: 'root',
  factory: () => '',
});

// =====================================================================
// SHARED NAVIGATION — sorgente unica della navigazione applicativa.
//
// Standard ufficiale per generare rotte e navigare: nessun path hardcoded
// nei componenti/feature. Vedi `AppRoutes` (registry tipizzato),
// `AppNavigationService` (navigazione imperativa) e `APP_PRIMARY_NAV` (menu).
// =====================================================================
export {
  AppRoutes,
  ROUTE_SEGMENTS,
  ROUTE_PARAMS,
  ROUTE_QUERY,
  routePath,
  projectQueryParams,
} from './app-routes';
export { AppNavigationService } from './app-navigation.service';
export { APP_PRIMARY_NAV } from './models/nav-item.model';
export type { NavItem, NavGroup } from './models/nav-item.model';
export type {
  RouteParam,
  RouteCommands,
  EntityRouteCommands,
  ProjectContext,
} from './types/route-command.types';

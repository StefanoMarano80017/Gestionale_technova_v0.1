import { ProjectContext, RouteCommands, RouteParam } from './types/route-command.types';

/**
 * SORGENTE UNICA della navigazione applicativa.
 *
 * - `ROUTE_SEGMENTS` / `ROUTE_PARAMS`: pezzi atomici dei path, usati sia dalla
 *   configurazione del Router (`app.routes.ts`) sia dal registry qui sotto →
 *   rinominare una rotta si fa in UN solo punto.
 * - `AppRoutes`: registry tipizzato che genera i command array per
 *   `Router.navigate` / `[routerLink]`. Nessuna stringa magica nei consumer.
 * - `routePath`: helper per ottenere l'URL stringa (es. confronti `startsWith`).
 *
 * Tree-shakable (oggetto `const` di funzioni pure) e privo di dipendenze Angular.
 */

/** Segmenti di path (senza slash). Riusati da config Router e da `AppRoutes`. */
export const ROUTE_SEGMENTS = {
  login: 'login',
  scheduler: 'scheduler',
  schedulerTimeline: 'timeline',
  schedulerCalendar: 'calendar',
  projects: 'projects',
  employees: 'employees',
  reconciliation: 'reconciliation',
} as const;

/** Nomi dei parametri di rotta. Riusati da config Router e dalle pagine. */
export const ROUTE_PARAMS = {
  employeeId: 'employeeId',
  projectId: 'projectId',
} as const;

/**
 * Nomi dei query param. Sorgente unica della chiave: le pagine destinatarie
 * dichiarano un `input()` con LO STESSO nome (`withComponentInputBinding` lega
 * i query param agli input omonimi) → niente stringhe magiche sui due lati.
 */
export const ROUTE_QUERY = {
  project: 'project',
} as const;

/** Prefissa un segmento per formare un path assoluto (primo comando). */
const abs = (segment: string): string => `/${segment}`;

const S = ROUTE_SEGMENTS;

/**
 * Registry tipizzato delle rotte. Ogni voce è una funzione che ritorna i comandi
 * assoluti; i parametri sono tipizzati (`RouteParam`).
 */
export const AppRoutes = {
  dashboard: {
    root: (): RouteCommands => ['/'],
  },

  auth: {
    login: (): RouteCommands => [abs(S.login)],
  },

  scheduler: {
    /** Base (redirige a timeline). Utile per i link di menu. */
    root: (): RouteCommands => [abs(S.scheduler)],
    timeline: (): RouteCommands => [abs(S.scheduler), S.schedulerTimeline],
    calendar: (): RouteCommands => [abs(S.scheduler), S.schedulerCalendar],
    calendarEmployee: (employeeId: RouteParam): RouteCommands => [
      abs(S.scheduler),
      S.schedulerCalendar,
      employeeId,
    ],
  },

  reconciliation: {
    root: (): RouteCommands => [abs(S.reconciliation)],
    employee: (employeeId: RouteParam): RouteCommands => [abs(S.reconciliation), employeeId],
  },

  projects: {
    root: (): RouteCommands => [abs(S.projects)],
    detail: (projectId: RouteParam): RouteCommands => [abs(S.projects), projectId],
  },

  employees: {
    root: (): RouteCommands => [abs(S.employees)],
    detail: (employeeId: RouteParam): RouteCommands => [abs(S.employees), employeeId],
  },
} as const;

/**
 * Converte un command array assoluto nel path URL corrispondente.
 * Es. `['/scheduler', 'calendar']` → `'/scheduler/calendar'`.
 * Pensato per confronti su `NavigationEnd.urlAfterRedirects` (prefissi sezione).
 */
export const routePath = (commands: RouteCommands): string => commands.join('/');

/**
 * Query param tipizzati per il contesto di commessa (Progetti → Scheduler/
 * Riconciliazione). Ritorna `undefined` se nessuna commessa, così l'URL resta
 * pulito. Unico punto in cui compare la chiave `project`.
 */
export const projectQueryParams = (
  ctx: ProjectContext,
): Record<string, string> | undefined =>
  ctx.project == null ? undefined : { [ROUTE_QUERY.project]: String(ctx.project) };

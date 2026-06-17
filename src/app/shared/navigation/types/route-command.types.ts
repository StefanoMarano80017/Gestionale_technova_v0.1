/**
 * Tipi di base del layer di navigazione.
 *
 * Un "command array" è la forma che Router/`routerLink` accettano per costruire
 * un URL (`['/projects', 42]`). Centralizzarne il tipo evita stringhe magiche e
 * rende type-safe sia la navigazione imperativa sia quella dichiarativa.
 */

/** Parametro di rotta: id numerico o stringa (slug). */
export type RouteParam = string | number;

/**
 * Contesto di commessa per le aperture cross-feature (Progetti → Scheduler/
 * Riconciliazione). Tipizzato: niente più `queryParams: { project: code }`
 * sparsi nei componenti. La chiave query è centralizzata in `ROUTE_QUERY`.
 */
export interface ProjectContext {
  readonly project?: RouteParam;
}

/** Array di comandi per `Router.navigate` / `[routerLink]`. */
export type RouteCommands = readonly (string | number)[];

/**
 * Coppia root/detail di una feature selezionabile. È il contratto consumato da
 * `connectSelectionToRoute` per la sincronizzazione bidirezionale rotta ↔ stato.
 */
export interface EntityRouteCommands<TId extends RouteParam = RouteParam> {
  /** Comandi della vista elenco (nessuna selezione). */
  root(): RouteCommands;
  /** Comandi della vista di dettaglio per l'entità selezionata. */
  detail(id: TId): RouteCommands;
}

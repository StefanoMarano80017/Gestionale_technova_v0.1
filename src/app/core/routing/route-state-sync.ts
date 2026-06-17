import { Signal, effect, inject, untracked } from '@angular/core';
import { Router } from '@angular/router';

import { NotificationService } from '../services/notification.service';
import { RouteCommands } from '../../shared/navigation';

/**
 * Parsing di un id numerico positivo da un segmento di rotta.
 * Ritorna `null` per parametri assenti, vuoti o malformati (es. "abc", "-1", "1.5").
 */
export function parseNumericId(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * Parsing di un id "slug" (string) da un segmento di rotta.
 * Ritorna `null` per parametri assenti o vuoti; la validazione di esistenza
 * resta a carico del chiamante (`exists`).
 */
export function parseSlugId(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * Configurazione della sincronizzazione bidirezionale rotta ↔ stato per una
 * singola entità selezionabile (dipendente, progetto, persona in riconciliazione).
 */
export interface SelectionRouteConfig<TId> {
  /** Id grezzo dal parametro di rotta (signal da `input()` con component-input-binding). */
  readonly routeId: Signal<string | undefined>;
  /** Selezione canonica corrente, dal Facade. */
  readonly selected: Signal<TId | null>;
  /** Converte il parametro grezzo in id tipizzato, o `null` se malformato. */
  readonly parse: (raw: string) => TId | null;
  /** Verifica l'esistenza dell'entità (validazione contro la sorgente dati). */
  readonly exists: (id: TId) => boolean;
  /** Applica la selezione nel Facade. */
  readonly select: (id: TId) => void;
  /** Azzera la selezione nel Facade. */
  readonly clear: () => void;
  /**
   * `true` finché la sorgente dati non è pronta. Quando i dati sono asincroni,
   * la validazione viene rinviata invece di trattare l'id come "non trovato".
   */
  readonly loading?: Signal<boolean>;
  /** Comandi della vista elenco (da `AppRoutes`), es. `AppRoutes.employees.root`. */
  readonly root: () => RouteCommands;
  /** Comandi della vista di dettaglio (da `AppRoutes`), es. `AppRoutes.employees.detail`. */
  readonly detail: (id: TId) => RouteCommands;
  /** Etichetta dell'entità per la notifica di "non trovato". */
  readonly entityLabel: string;
}

/**
 * Collega in modo bidirezionale il parametro di rotta `:id` e la selezione del
 * Facade, con strategia centralizzata sui parametri non validi.
 *
 * Da invocare nel costruttore del componente di pagina (injection context).
 *
 * Flusso (unidirezionale, allineato a CLAUDE.md):
 *  - Rotta → Stato: l'id di rotta valido viene applicato via `select`; un id
 *    assente azzera la selezione; un id malformato o inesistente emette una
 *    notifica e reindirizza al path base (`clear` + redirect).
 *  - Stato → Rotta: la selezione canonica del Facade scrive l'URL (`replaceUrl`),
 *    così la selezione manuale dalla UI aggiorna la barra degli indirizzi.
 *
 * I due effetti convergono: applicare lo stesso valore a un signal è idempotente
 * e la navigazione verso l'URL già attivo è soppressa dal confronto degli id.
 */
export function connectSelectionToRoute<TId>(config: SelectionRouteConfig<TId>): void {
  const router = inject(Router);
  const notify = inject(NotificationService);

  // ── Rotta → Stato ──────────────────────────────────────────────────────
  effect(() => {
    const raw = config.routeId();

    // Nessun id in rotta → elenco senza selezione.
    if (raw == null) {
      untracked(() => config.clear());
      return;
    }

    // Dati non ancora pronti: rinvia la validazione (l'effetto rigira al load).
    if (config.loading?.()) return;

    const id = config.parse(raw);
    if (id == null || !config.exists(id)) {
      untracked(() => {
        notify.entityNotFound(config.entityLabel, raw);
        config.clear();
        router.navigate(config.root() as unknown[], {
          replaceUrl: true,
          queryParamsHandling: 'preserve',
        });
      });
      return;
    }

    untracked(() => config.select(id));
  });

  // ── Stato → Rotta ──────────────────────────────────────────────────────
  effect(() => {
    const sel = config.selected();
    const raw = config.routeId();

    const targetKey = sel == null ? null : String(sel);
    const currentKey = raw == null ? null : String(config.parse(raw) ?? raw);
    if (targetKey === currentKey) return;

    const command = sel == null ? config.root() : config.detail(sel);
    untracked(() =>
      router.navigate(command as unknown[], {
        replaceUrl: true,
        queryParamsHandling: 'preserve',
      }),
    );
  });
}

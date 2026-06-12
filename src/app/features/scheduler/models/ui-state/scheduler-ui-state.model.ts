export interface DateRange {
  start: Date;
  end: Date;
}

export interface PaginationState {
  first: number;
  rows: number;
}

/**
 * Sorgente di verità unica per la dimensione di pagina del paginator.
 * Usata da: default dello stato, fallback di onPageChange e binding del template,
 * così da evitare i valori "magici" divergenti (7/8/10) sparsi nel codice.
 * NB: si pagina sulle RISORSE, non sui task (vedi Empty State Enterprise).
 */
export const SCHEDULER_DEFAULT_PAGE_SIZE = 7;

export type ActivePanelType = 'resource' | 'generalStats' | null;

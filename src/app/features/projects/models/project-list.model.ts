import { ProjectCategory } from '../../../shared/domain';

/**
 * Stato di salute del progetto (semaforo): derivato da scadenza + avanzamento.
 *  - `on-track` → in linea con la pianificazione.
 *  - `at-risk`  → avanzamento sotto l'atteso o scadenza imminente.
 *  - `overdue`  → scaduto e non completato.
 */
export type ProjectStatus = 'on-track' | 'at-risk' | 'overdue';

/**
 * Riga della tabella Progetti: arricchisce il {@link Project} di dominio con i
 * dati gestionali (bando, date, budget, avanzamento, team) necessari alla
 * vista elenco. È un VIEW MODEL della feature: lo Scheduler/Riconciliazione
 * continuano a usare il `Project` snello condiviso.
 *
 * Date in formato ISO locale 'YYYY-MM-DD' (come task/milestone).
 */
export interface ProjectListItem {
  id: number;
  name: string;
  code: string;
  customer: string;
  category: ProjectCategory;
  /** Bando / linea di finanziamento di riferimento. */
  bando: string;
  startDate: string;
  endDate: string;
  /** Budget totale assegnato (euro). */
  budget: number;
  /** Budget già consumato (euro) — per la barra spesa/avanzamento economico. */
  budgetSpent: number;
  /** Avanzamento lavori 0–100. */
  progress: number;
  status: ProjectStatus;
  /** Nomi delle risorse coinvolte (combaciano con Employee.name). */
  team: string[];
  /** Progetto archiviato: escluso dalla vista attiva di default. */
  archived?: boolean;
}

/** Etichetta + colore tag per ogni stato (UI). */
export interface ProjectStatusMeta {
  label: string;
  /** AppTagColor compatibile. */
  color: 'success' | 'warning' | 'danger';
  icon: string;
}

export const PROJECT_STATUS_META: Record<ProjectStatus, ProjectStatusMeta> = {
  'on-track': { label: 'On track', color: 'success', icon: 'fa-solid fa-circle-check' },
  'at-risk': { label: 'At risk', color: 'warning', icon: 'fa-solid fa-triangle-exclamation' },
  overdue: { label: 'Overdue', color: 'danger', icon: 'fa-solid fa-circle-exclamation' },
};

/** Ordine di rilevanza per i chip filtro/legenda. */
export const PROJECT_STATUS_ORDER: ProjectStatus[] = ['on-track', 'at-risk', 'overdue'];

/**
 * Stato dei filtri della vista elenco. Una dimensione "vuota" (stringa vuota,
 * array vuoto, `null`) significa "nessun filtro" → tutti i progetti passano.
 */
export interface ProjectFilters {
  search: string;
  /** Stati inclusi; vuoto = tutti. */
  statuses: ProjectStatus[];
  /** Cliente selezionato; `null` = tutti. */
  customer: string | null;
  /** Nomi risorse selezionate (match con `ProjectListItem.team`); vuoto = tutti. */
  team: string[];
}

export const EMPTY_PROJECT_FILTERS: ProjectFilters = {
  search: '',
  statuses: [],
  customer: null,
  team: [],
};

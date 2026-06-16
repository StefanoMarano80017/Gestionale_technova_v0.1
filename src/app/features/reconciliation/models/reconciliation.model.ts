/* ============================================================
   MODELLI — Matrice di Riconciliazione OdS ↔ Timesheet
   View-model di presentazione + tipi di dominio locale (mock).
   Tutto qui è dato/forma: nessuna logica. La matematica vive nel
   builder puro (reconciliation.builder.ts).
   ============================================================ */

import { ResourceStats } from '../../scheduler/models';

/** Stato semaforo di audit per una cella/aggregato. */
export type ReconStatus = 'ok' | 'warn' | 'hot' | 'extra' | 'none';

/** Orizzonte temporale della pivot. */
export type ReconHorizon = 'anno' | 'mese';

/** Categoria di un work package ai fini della stats-bar (ricerca vs sviluppo). */
export type WpCategory = 'ricerca' | 'sviluppo';

/** Work package = riga di budget dell'OdS (sapore R&S). */
export interface WorkPackage {
  code: string;
  name: string;
  color: string;
  category: WpCategory;
}

/** Versione di Ordine di Servizio. */
export interface OdsVersion {
  id: string;
  label: string;
  state: string;
  date: string;
}

/** Progetto selezionabile in toolbar. */
export interface ReconProject {
  code: string;
  name: string;
  active?: boolean;
}

/** Persona (dipendente) all'interno di un ruolo. */
export interface Person {
  id: string;
  /** iniziali per l'avatar */
  in: string;
  /** nome completo */
  nm: string;
  /** titolo/qualifica */
  title: string;
}

/** Gruppo-ruolo del progetto (sorgente dati grezza). */
export interface Role {
  id: string;
  label: string;
  /** work package tipici del ruolo */
  wps: string[];
  people: Person[];
}

/** Riga di piano OdS grezza: budget per OGNI versione (versionId → ore). */
export interface RawCellLine {
  wp: string;
  budgets: Record<string, number>;
}

/** Riga di piano OdS normalizzata su due versioni (A = mostrata, B = confronto). */
export interface CellLine {
  wp: string;
  budget: number;
  budget0: number;
}

/** Voce di timesheet (consuntivo) dentro una cella. */
export interface ReconEntry {
  /** etichetta data "M/GG" */
  date: string;
  /** giorno del mese (1..31) — usato per lo split settimanale */
  day: number;
  /** codice progetto/OdS (chiave per colore e righe) */
  wp: string;
  task: string;
  hours: number;
  /** categoria ricerca/sviluppo (da task.taskCategory) per lo split stats-bar */
  category: WpCategory;
}

/**
 * Cella grezza (per persona × mese) prima della normalizzazione di versione.
 * Contiene il budget di TUTTE le versioni (per riga) e il consuntivo.
 *  a  = consuntivo (invariante rispetto alla versione)
 */
export interface RawCell {
  a: number;
  lines: RawCellLine[];
  entries: ReconEntry[];
}

/**
 * Cella normalizzata su due versioni scelte.
 *  b  = budget della versione A (mostrata)
 *  b0 = budget della versione B (confronto in simulazione)
 *  a  = consuntivo
 */
export interface ReconCellVM {
  b: number;
  b0: number;
  a: number;
  lines: CellLine[];
  entries: ReconEntry[];
  /** split ricerca/sviluppo del consuntivo, per la stats-bar condivisa. */
  stats: ResourceStats;
}

/** Intestazione di colonna periodo. */
export interface ReconColumnVM {
  key: string;
  label: string;
  sub: string;
  isCurrent: boolean;
  /** mese nell'anno (0..11) — per le etichette. */
  monthIdx?: number;
  /** anno della colonna (orizzonte 'anno'). */
  year?: number;
  /** mese assoluto (anno*12 + mese) — chiave di lookup nelle celle. */
  monthAbs?: number;
  /** indice settimana (0..3) per l'orizzonte 'mese'. */
  week?: number;
}

/** Coppia consuntivo/budget aggregata. */
export interface ReconPair {
  a: number;
  b: number;
}

/** Riga persona della pivot. */
export interface ReconRowVM {
  person: Person;
  cells: ReconCellVM[];
  total: ReconPair;
  status: ReconStatus;
  /** larghezza barra avanzamento 0..100 */
  fillPct: number;
  /** split ricerca/sviluppo aggregato della riga (per SchedulerResource). */
  stats: ResourceStats;
}

/** Gruppo-ruolo nella pivot, con totali per colonna e totale di gruppo. */
export interface ReconRoleGroupVM {
  role: Role;
  rows: ReconRowVM[];
  colTotals: ReconPair[];
  grandTotal: ReconPair;
  color: string;
}

/** Totali di progetto (footer). */
export interface ReconTotalsVM {
  colTotals: ReconPair[];
  /** split ricerca/sviluppo per colonna (stats-bar dei totali parziali di colonna). */
  colStats: ResourceStats[];
  grandTotal: ReconPair;
  /** split ricerca/sviluppo aggregato di progetto (per la stats-bar del footer). */
  stats: ResourceStats;
}

/** View-model completo consumato dal componente pivot. */
export interface ReconMatrixVM {
  columns: ReconColumnVM[];
  roleGroups: ReconRoleGroupVM[];
  totals: ReconTotalsVM;
  peopleCount: number;
}

/** Dataset di dominio locale (mock) consumato dal builder. */
export interface ReconDataset {
  /** etichette brevi dei 12 mesi (Gen..Dic), riusate per ogni anno. */
  months: string[];
  monthsFull: string[];
  wps: WorkPackage[];
  roles: Role[];
  /** personId -> { meseAssoluto (anno*12+mese) -> cella grezza }. */
  matrix: Record<string, Record<number, RawCell>>;
  versions: OdsVersion[];
  projects: ReconProject[];
  /** anni selezionabili nel range (asse pluriennale). */
  years: number[];
  /** mese corrente in forma assoluta (anno*12 + mese). */
  currentAbs: number;
}

/** Contesto passato allo slide-over di dettaglio cella. */
export interface CellDetailContext {
  person: Person;
  role: Role;
  periodLabel: string;
  periodKind: ReconHorizon;
  project: ReconProject;
  version: OdsVersion;
  cell: ReconCellVM;
  sim: boolean;
  fromVersion: OdsVersion;
  /** palette WP per risolvere colore/nome di righe e voci. */
  wps: WorkPackage[];
}

import { AppAvatarStatus, AppTagColor } from '../../../shared';
import { ProjectCategory } from '../../../shared/domain';

/**
 * VIEW MODEL della feature Employees. Arricchisce l'`Employee` snello condiviso
 * (`{ id, name, role? }`) con i dati gestionali necessari alla scheda operativa
 * (contratto, presenze, assenze, coinvolgimento progetti). Lo Scheduler e la
 * Riconciliazione continuano a usare l'`Employee` di dominio.
 *
 * Tutti i valori display-ready sono mappati su token/metadata (vedi *_META),
 * così i template non eseguono trasformazioni di business.
 */

// ── Tassonomie ─────────────────────────────────────────────────────────
export type EmploymentStatus = 'active' | 'expiring' | 'expired' | 'suspended';
export type ContractType = 'permanent' | 'fixed-term' | 'consultant' | 'apprenticeship';
export type AvailabilityStatus = 'available' | 'partial' | 'unavailable';
export type AttendanceTrend = 'up' | 'down' | 'flat';

// ── Sotto-ViewModel ────────────────────────────────────────────────────
export interface ContractOverview {
  type: ContractType;
  /** ISO yyyy-mm-dd. */
  start: string;
  /** ISO yyyy-mm-dd; `null` = tempo indeterminato. */
  end: string | null;
  weeklyHours: number;
  /** Stato derivato (rischio contrattuale) — già calcolato nel data layer. */
  status: EmploymentStatus;
}

export interface MonthPresence {
  /** Etichetta mese breve (es. 'Gen'). */
  label: string;
  /** Tasso di presenza del mese, 0–100. */
  rate: number;
}

export interface AttendanceOverview {
  /** Tasso di presenza del mese corrente, 0–100. */
  rate: number;
  workedDays: number;
  expectedDays: number;
  /** Ultimi mesi (ultimo = mese corrente) per la sparkline. */
  monthly: MonthPresence[];
  trend: AttendanceTrend;
}

export interface AbsenceOverview {
  /** Giorni di ferie godute nell'anno. */
  vacationDays: number;
  /** Giorni di malattia nell'anno. */
  sickDays: number;
  /** Permessi / altre assenze nell'anno. */
  otherDays: number;
}

export interface EmployeeAssignment {
  projectCode: string;
  projectName: string;
  category: ProjectCategory;
  /** Quota di impegno sul progetto, 0–100. */
  allocation: number;
}

export interface ProjectInvolvement {
  activeProjects: number;
  assignments: EmployeeAssignment[];
}

/** Riga elenco + sorgente della scheda di dettaglio (master e detail). */
export interface EmployeeListItem {
  id: number;
  name: string;
  imageUrl?: string | null;
  role: string;
  department: string;
  /** Matricola (es. 'TN-0007'). */
  employeeCode: string;
  availability: AvailabilityStatus;
  contract: ContractOverview;
  attendance: AttendanceOverview;
  absence: AbsenceOverview;
  involvement: ProjectInvolvement;
}

// ── Filtri ──────────────────────────────────────────────────────────────
export interface EmployeeFilters {
  search: string;
  department: string | null;
  statuses: EmploymentStatus[];
}

export const EMPTY_EMPLOYEE_FILTERS: EmployeeFilters = {
  search: '',
  department: null,
  statuses: [],
};

// ── Metadata display-ready ───────────────────────────────────────────────
export interface EmploymentStatusMeta {
  label: string;
  /** Colore semantico mappato su AppTagComponent. */
  color: AppTagColor;
  icon: string;
}

export const EMPLOYMENT_STATUS_META: Record<EmploymentStatus, EmploymentStatusMeta> = {
  active: { label: 'Attivo', color: 'success', icon: 'fa-solid fa-circle-check' },
  expiring: { label: 'In scadenza', color: 'warning', icon: 'fa-solid fa-hourglass-half' },
  expired: { label: 'Scaduto', color: 'danger', icon: 'fa-solid fa-circle-exclamation' },
  suspended: { label: 'Sospeso', color: 'default', icon: 'fa-solid fa-circle-pause' },
};

/** Ordine canonico per i filtri segmentati. */
export const EMPLOYMENT_STATUS_ORDER: readonly EmploymentStatus[] = [
  'active',
  'expiring',
  'expired',
  'suspended',
];

export const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  permanent: 'Tempo indeterminato',
  'fixed-term': 'Tempo determinato',
  consultant: 'Collaborazione',
  apprenticeship: 'Apprendistato',
};

export interface AvailabilityMeta {
  label: string;
  /** Mappato sull'indicatore di stato di AppAvatarComponent. */
  avatarStatus: AppAvatarStatus;
}

export const AVAILABILITY_META: Record<AvailabilityStatus, AvailabilityMeta> = {
  available: { label: 'Disponibile', avatarStatus: 'online' },
  partial: { label: 'Parziale', avatarStatus: 'busy' },
  unavailable: { label: 'Non disponibile', avatarStatus: 'offline' },
};

/** Colore semantico (token AppTag) per categoria progetto, riuso del linguaggio progetti. */
export const PROJECT_CATEGORY_META: Record<ProjectCategory, { label: string; color: AppTagColor }> = {
  ricerca: { label: 'Ricerca', color: 'info' },
  sviluppo: { label: 'Sviluppo', color: 'success' },
  altro: { label: 'Altro', color: 'default' },
};

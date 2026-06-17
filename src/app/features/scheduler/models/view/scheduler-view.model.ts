import { ResourceStats, TaskCategory, TaskType, TaskLog } from '../../../../shared/domain';

export interface SchedulerViewModel {
  days: SchedulerDay[];
  rows: SchedulerRowViewModel[];
  summary: SchedulerSummaryViewModel;
  // UI LAYOUT METRICS
  timelineWidth: number;
  // UX REATTIVA: flag pre-calcolato per pilotare l'overlay di Empty State
  // senza scansionare ricorsivamente le righe/task in fase di Change Detection.
  hasTasks: boolean;
  // PAGINAZIONE: numero TOTALE di risorse filtrate (prima dello slice di pagina).
  // È il `totalRecords` del paginator: si conta sulle risorse, non sui task.
  totalResources: number;
}

export interface SchedulerProject {
  id: number | string;
  name: string;
  // opzionale ma utile in futuro
  color?: string;
  active?: boolean;
}

export interface SchedulerSummaryViewModel {
  stats: ResourceStats;
  totalResources: number;
  totalTasks: number;
  overloadedResources: number;
  utilization: number;
  projects: ProjectStatsViewModel[];
}

export interface ProjectStatsViewModel {
  projectName: string;
  ricerca: number;
  sviluppo: number;
  total: number;
  ferie: number;
  color?: string;
}

export interface SchedulerRowViewModel {
  resource: string;
  resourceId?: string;
  role?: string;
  tasks: SchedulerTaskViewModel[];
  lanes: SchedulerTaskViewModel[][];
  stats: ResourceStats;
  height?: number;
  laneHeight: number;
}

export interface SchedulerTaskViewModel {
  id: number;
  label?: string;
  ProjectName?: string;
  ORName?: string;
  TaskName?: string;
  taskCategory?: TaskCategory;
  type?: TaskType;
  dailyLogs?: TaskLog[];
  start: string;
  end: string;
  stats: ResourceStats;
  layout: TaskLayoutInfo;
}

export interface SchedulerDay {
  date: Date;
  label: string | number;
  x: number;
  type?: DayType;
  limit?: Daylimit;
  monthLabel?: string;
  monthStart?: boolean;
  unitWidth: number;
  viewType: SchedulerViewMode;
}

export interface TaskLayoutInfo {
  x: number;
  width: number;
  laneIndex?: number;
  color?: string;
  isClampedStart?: boolean;
  isClampedEnd?: boolean;
}

export type SchedulerViewMode = 'day' | 'week' | 'month';

/**
 * Modalità di LAYOUT dello scheduler, ortogonale allo zoom temporale
 * (`SchedulerViewMode`): `'scheduler'` = timeline orizzontale (Gantt),
 * `'calendar'` = griglia mensile mono-risorsa (stile Google Calendar).
 * NB: tenuto separato da `SchedulerViewMode` di proposito — quest'ultimo
 * pilota la geometria pura della timeline (switch senza ramo `default`),
 * mentre il calendario è un layout 2D che bypassa quella geometria.
 */
export type SchedulerDisplayMode = 'scheduler' | 'calendar';

export type DayType = 'weekday' | 'saturday' | 'sunday' | 'holiday';
export type Daylimit = 'endMonth' | 'day';

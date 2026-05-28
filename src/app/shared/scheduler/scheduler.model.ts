export type SchedulerViewMode = 'day' | 'week' | 'month';

// TIPI ARRICCHITI PER UI
export interface SchedulerProject {
  id: number | string;
  name: string;

  // opzionale ma utile in futuro
  color?: string;
  active?: boolean;
}

export interface SchedulerViewModel {
  days: SchedulerDay[];
  rows: SchedulerRowViewModel[];
  timelineWidth: number;
  summary: SchedulerSummaryViewModel;
}

export interface ProjectStatsViewModel {
  projectName: string;

  ricerca: number;
  sviluppo: number;

  total: number;
  ferie: number;

  color?: string;
}

export interface SchedulerSummaryViewModel {
  stats: ResourceStats;

  totalResources: number;
  totalTasks: number;

  overloadedResources: number;
  utilization: number;

  projects: ProjectStatsViewModel[];
}


export interface SchedulerRowViewModel {
  resource: string;
  tasks: SchedulerTaskViewModel[];
  lanes: SchedulerTaskViewModel[][];
  height?: number;
  stats: ResourceStats;
}

export interface TaskLog {
  date: string;
  hours: number;
  note: string;
}

export type TaskCategory = 'ricerca' | 'sviluppo' | string;
export type TaskType = 'holiday' | string;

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

export interface ResourceStats {
  ricerca: number;
  ricercaPercent: number;
  sviluppo: number;
  sviluppoPercent: number;
  ferieOre: number;
  feriePercent: number;
  totalAllocated: number;
  capacity: number;
  percentage: number;
}

export type DayType = 'weekday' | 'saturday' | 'sunday' | 'holiday';
export type Daylimit = 'endMonth' | 'day';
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

// TIPI GREZZI DA API
export interface SchedulerTaskData {
  id: number;
  label?: string;
  ProjectName?: string;
  TaskName?: string;
  dailyLogs?: TaskLog[];
  start: string;
  end: string;
  ORName?: string;
  taskCategory?: TaskCategory;
  type?: TaskType;
}

export interface SchedulerRow {
  resource: string;
  tasks: SchedulerTaskData[];
}

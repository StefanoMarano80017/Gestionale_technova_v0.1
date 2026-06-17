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
  resourseId?: string;
  role?: string;
  tasks: SchedulerTaskData[];
}

export interface TaskLog {
  date: string;
  hours: number;
  note: string;
}

export type TaskCategory = 'ricerca' | 'sviluppo' | string;
export type TaskType = 'holiday' | string;

export interface DateRange {
  start: Date;
  end: Date;
}

export interface PaginationState {
  first: number;
  rows: number;
}

export type ActivePanelType = 'resource' | 'generalStats' | null;

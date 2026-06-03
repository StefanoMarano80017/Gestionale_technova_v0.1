export interface Project {
  id: number;
  name: string;
  code: string;
  customer: string;
  category: ProjectCategory;
}

export type ProjectCategory = 'ricerca' | 'sviluppo' | 'altro';

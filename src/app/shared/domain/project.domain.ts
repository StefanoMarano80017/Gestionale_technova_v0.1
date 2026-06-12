export interface Project {
  id: number;
  name: string;
  code: string;
  customer: string;
  category: ProjectCategory;
}

export type ProjectCategory = 'ricerca' | 'sviluppo' | 'altro';

/**
 * Milestone/scadenza di progetto: dato di dominio in SOLA LETTURA, esposto dal
 * domain service. Collegato al progetto per NOME (come i task → barre/colore/filtro).
 * `date` è una stringa ISO locale 'YYYY-MM-DD' (stesso formato di task.start/end).
 */
export interface ProjectMilestone {
  id: string;
  projectName: string;
  label: string;
  date: string;
}

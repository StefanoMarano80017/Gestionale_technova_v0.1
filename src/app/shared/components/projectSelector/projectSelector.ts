import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Popover, PopoverModule } from 'primeng/popover';

import { Project } from '../../../features/scheduler/models/index';
import { colorUtils } from '../../../features/scheduler/services/utils/color.utils';

export type ProjectSelectorMode = 'multi' | 'single';

/**
 * Selettore progetti condiviso con due modalità:
 *  - `multi`  → pill filtro + popover checkbox (selezione multipla).
 *  - `single` → stepper (‹ ›) + popover radio (progetto singolo).
 *
 * Gemello di `EmployeeSelectorComponent`: stessa shell (pill/stepper/popover),
 * ma le righe mostrano pallino-colore + codice + nome invece dell'avatar.
 * La modalità `single` espone `active`/`activeChange` e gli eventi `prev`/`next`
 * per le frecce; sta al contenitore decidere cosa significhi "prec./succ.".
 */
@Component({
  selector: 'app-project-selector',
  standalone: true,
  imports: [CommonModule, PopoverModule],
  templateUrl: './projectSelector.html',
  styleUrl: './projectSelector.scss',
})
export class ProjectSelectorComponent {
  @Input() mode: ProjectSelectorMode = 'multi';

  @Input() projects: Project[] = [];

  // MULTI
  @Input() selected: Project[] = [];
  @Output() selectedChange = new EventEmitter<Project[]>();

  // SINGLE
  @Input() active: Project | null = null;
  @Output() activeChange = new EventEmitter<Project>();

  @Output() prev = new EventEmitter<void>();
  @Output() next = new EventEmitter<void>();

  /** Riferimento al popover PrimeNG (overlay agganciato al trigger). */
  @ViewChild('pop') pop!: Popover;

  // -----------------------------
  // BADGE / STATO FILTRO (multi)
  // -----------------------------
  /** Filtro "attivo" = selezione parziale (0 < n < totale). */
  get filterActive(): boolean {
    const n = this.selected?.length ?? 0;
    return n > 0 && n < (this.projects?.length ?? 0);
  }

  /** Numero nel badge: i selezionati se il filtro è attivo, altrimenti il totale. */
  get badge(): number {
    return this.filterActive ? this.selected.length : (this.projects?.length ?? 0);
  }

  // -----------------------------
  // MULTI
  // -----------------------------
  isSelected(project: Project): boolean {
    return this.selected?.some((p) => p.id === project.id) ?? false;
  }

  toggle(project: Project): void {
    if (this.mode === 'single') {
      this.setActive(project);
      return;
    }

    const updated = this.isSelected(project)
      ? this.selected.filter((p) => p.id !== project.id)
      : [...(this.selected ?? []), project];

    this.selectedChange.emit(updated);
  }

  clear(): void {
    this.selectedChange.emit([]);
  }

  // -----------------------------
  // SINGLE
  // -----------------------------
  setActive(project: Project): void {
    this.activeChange.emit(project);
    this.pop?.hide();
  }

  isActive(project: Project): boolean {
    return this.active?.id === project.id;
  }

  // -----------------------------
  // STEPPER ACTIONS
  // -----------------------------
  onPrev(): void {
    this.prev.emit();
  }

  onNext(): void {
    this.next.emit();
  }

  /** Apre/chiude il popover ancorandolo all'elemento che ha originato l'evento. */
  togglePop(event: Event): void {
    this.pop?.toggle(event);
  }

  /** Colore deterministico del progetto (tema-aware), derivato dal nome. */
  projectColor(project: Project): string {
    return colorUtils.generateProjectColor(project.name);
  }
}

import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Popover, PopoverModule } from 'primeng/popover';

import { AppAvatarComponent } from '../avatar/avatar';
import { Employee } from '../../../features/scheduler/models/index';

export type EmployeeSelectorMode = 'multi' | 'single';

/**
 * Selettore dipendenti condiviso con due modalità:
 *  - `multi`  → pill filtro + popover checkbox (selezione multipla).
 *  - `single` → stepper (‹ ›) + popover radio (risorsa singola).
 *
 * Entrambe le modalità lavorano su oggetti {@link Employee}. La modalità
 * `single` espone `active`/`activeChange` e gli eventi `prev`/`next` per le
 * frecce; sta al contenitore decidere cosa significhi "precedente/successivo".
 */
@Component({
  selector: 'app-employee-selector',
  standalone: true,
  imports: [CommonModule, PopoverModule, AppAvatarComponent],
  templateUrl: './employeeSelector.html',
  styleUrl: './employeeSelector.scss',
})
export class EmployeeSelectorComponent {
  @Input() mode: EmployeeSelectorMode = 'multi';

  @Input() employees: Employee[] = [];

  // MULTI
  @Input() selected: Employee[] = [];
  @Output() selectedChange = new EventEmitter<Employee[]>();

  // SINGLE
  @Input() active: Employee | null = null;
  @Output() activeChange = new EventEmitter<Employee>();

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
    return n > 0 && n < (this.employees?.length ?? 0);
  }

  /** Numero nel badge: i selezionati se il filtro è attivo, altrimenti il totale. */
  get badge(): number {
    return this.filterActive ? this.selected.length : (this.employees?.length ?? 0);
  }

  // -----------------------------
  // MULTI
  // -----------------------------
  isSelected(emp: Employee): boolean {
    return this.selected?.some((e) => e.id === emp.id) ?? false;
  }

  toggle(emp: Employee): void {
    if (this.mode === 'single') {
      this.setActive(emp);
      return;
    }

    const updated = this.isSelected(emp)
      ? this.selected.filter((e) => e.id !== emp.id)
      : [...(this.selected ?? []), emp];

    this.selectedChange.emit(updated);
  }

  clear(): void {
    this.selectedChange.emit([]);
  }

  // -----------------------------
  // SINGLE
  // -----------------------------
  setActive(emp: Employee): void {
    this.activeChange.emit(emp);
    this.pop?.hide();
  }

  isActive(emp: Employee): boolean {
    return this.active?.id === emp.id;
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
}

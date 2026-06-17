import { Component, inject, input, output, signal } from '@angular/core';

import { AppAvatarComponent } from '../avatar/avatar';
import { Employee } from '../../domain/employee.domain';
import { AppNavigationService } from '../../navigation';
import { AppButtonComponent } from "../button/button";

export type EmployeePopoverListMode = 'multi' | 'single' | 'readonly';

/**
 * Presentational list used inside popovers that show a collection of employees.
 * Supports three modes:
 *  - `multi`    → checkbox selection (multiple).
 *  - `single`   → radio selection (one at a time).
 *  - `readonly` → display-only, no selection affordances.
 *
 * Consumed by EmployeeSelectorComponent and AppAvatarGroupComponent so that
 * the employee row template exists in exactly one place.
 */
@Component({
  selector: 'app-employee-popover-list',
  standalone: true,
  imports: [AppAvatarComponent, AppButtonComponent],
  templateUrl: './employee-popover-list.html',
  styleUrl: './employee-popover-list.scss',
})
export class EmployeePopoverListComponent {
  employees     = input<Employee[]>([]);
  selected      = input<Employee[]>([]);
  active        = input<Employee | null>(null);
  mode          = input<EmployeePopoverListMode>('readonly');
  ActiveAction  = input<Boolean>(false);

  selectedChange  = output<Employee[]>();
  activeChange    = output<Employee>();

  readonly hoveredEmployee = signal<Employee | null>(null);

  private readonly nav = inject(AppNavigationService);

  get headerCount(): string {
    const total = this.employees().length;
    if (this.mode() === 'multi') return `${this.selected().length}/${total}`;
    if (this.mode() === 'single') return `${this.active() ? 1 : 0}/${total}`;
    return `${total}`;
  }

  isRowSelected(emp: Employee): boolean {
    if (this.mode() === 'multi') return this.selected().some((e) => e.id === emp.id);
    if (this.mode() === 'single') return this.active()?.id === emp.id;
    return false;
  }

  onRowClick(emp: Employee): void {
    const m = this.mode();
    if (m === 'readonly') return;
    if (m === 'single') {
      this.activeChange.emit(emp);
      return;
    }
    const curr = this.selected();
    const updated = this.isRowSelected(emp) ? curr.filter((e) => e.id !== emp.id) : [...curr, emp];
    this.selectedChange.emit(updated);
  }

  onClear(): void {
    this.selectedChange.emit([]);
  }

  onMouseEnter(emp: Employee): void {
    this.hoveredEmployee.set(emp);
  }

  onMouseLeave(): void {
    this.hoveredEmployee.set(null);
  }

  isHovered(emp: Employee): boolean {
    return this.hoveredEmployee()?.id === emp.id;
  }

  // ── Azioni di riga (apertura cross-feature contestuale al progetto) ──
  protected openEmployee(e: Employee): void {
    this.nav.toEmployee(e.id);
  }

  protected openScheduler(e: Employee): void {
    this.nav.toSchedulerCalendarEmployee(e.id);
  }
}

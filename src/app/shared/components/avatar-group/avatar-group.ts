import { Component, ViewChild, computed, input, signal } from '@angular/core';

import { Popover, PopoverModule } from 'primeng/popover';

import { AppAvatarComponent, AppAvatarSize } from '../avatar/avatar';
import { AppButtonComponent, AppButtonSize } from '../button/button';
import { EmployeePopoverListComponent } from '../employee-popover-list/employee-popover-list';
import { Employee } from '../../domain/employee.domain';

/**
 * Displays a compact row of employee avatars with an optional overflow
 * indicator (+N) and an expand chevron that opens a full employee list
 * inside a PrimeNG popover.
 *
 * The popover content is rendered by EmployeePopoverListComponent in
 * readonly mode — the same list already used by EmployeeSelectorComponent.
 *
 * @example
 *   <app-avatar-group [employees]="team" size="sm" [maxVisible]="3" />
 */
@Component({
  selector: 'app-avatar-group',
  standalone: true,
  imports: [AppAvatarComponent, AppButtonComponent, EmployeePopoverListComponent, PopoverModule],
  templateUrl: './avatar-group.html',
  styleUrl: './avatar-group.scss',
})
export class AppAvatarGroupComponent {
  employees   = input<Employee[]>([]);
  size        = input<AppAvatarSize>('md');
  maxVisible  = input<number>(4);
  disabled    = input<boolean>(false);

  @ViewChild('pop') pop!: Popover;

  readonly isHovered = signal(false);
  readonly isPopoverOpen = signal(false);

  visibleEmployees = computed(() => this.employees().slice(0, this.maxVisible()));
  overflowCount = computed(() => Math.max(0, this.employees().length - this.maxVisible()));

  /**
   * Maps avatar size to the closest icon-only button height.
   * Button sm=24px, md=32px, lg=40px match avatar xs, sm, md respectively.
   */
  buttonSize = computed((): AppButtonSize => {
    const map: Record<AppAvatarSize, AppButtonSize> = {
      xs: 'sm',
      sm: 'md',
      md: 'lg',
      lg: 'lg',
    };
    return map[this.size()];
  });

  overflowAriaLabel = computed(() => {
    const n = this.overflowCount();
    return `+${n} more employee${n !== 1 ? 's' : ''}`;
  });

  onMouseEnter(): void {
    this.isHovered.set(true);
  }

  onMouseLeave(): void {
    this.isHovered.set(false);
  }

  togglePop(event: Event): void {
    if (this.disabled()) return;
    this.pop?.toggle(event);
  }
  
  readonly isActive = computed(() => this.isHovered() || this.isPopoverOpen());
}

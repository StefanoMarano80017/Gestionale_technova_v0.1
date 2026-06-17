import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import {
  AppAvatarGroupComponent,
  AppButtonComponent,
  AppTagComponent,
} from '../../../../shared';
import { colorUtils } from '../../../scheduler/services/utils/color.utils';
import { PROJECT_STATUS_META, ProjectListItem, ProjectStatusMeta } from '../../models';

/**
 * Scheda operativa del progetto selezionato (presentazionale).
 *
 * Mini-dashboard a sezioni (riepilogo, finanziamento, budget, avanzamento, team)
 * consumata dentro la `MasterDetailWorkspace`. Consuma il ViewModel
 * `ProjectListItem`: nessuna trasformazione di business nel template, solo helper
 * di formato/lookup. Coerente con `employee-workspace`.
 */
@Component({
  selector: 'app-project-workspace',
  standalone: true,
  imports: [AppTagComponent, AppAvatarGroupComponent, AppButtonComponent],
  templateUrl: './project-workspace.html',
  styleUrl: './project-workspace.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectWorkspace {
  readonly project = input.required<ProjectListItem>();

  readonly openScheduler = output<void>();
  readonly openRecon = output<void>();

  protected readonly statusMeta = computed<ProjectStatusMeta>(
    () => PROJECT_STATUS_META[this.project().status],
  );

  protected readonly budgetPercent = computed(() => {
    const p = this.project();
    if (p.budget <= 0) return 0;
    return Math.min(100, Math.round((p.budgetSpent / p.budget) * 100));
  });

  protected readonly budgetHot = computed(() => this.budgetPercent() >= 90);

  protected readonly accent = computed(() => colorUtils.generateProjectColor(this.project().name));

  protected readonly categoryLabel = computed(() => {
    const c = this.project().category;
    return c.charAt(0).toUpperCase() + c.slice(1);
  });

  /** "121k €" / "1,2M €" — compatto, locale italiano. */
  protected money(value: number): string {
    if (value >= 1_000_000)
      return `${(value / 1_000_000).toLocaleString('it-IT', { maximumFractionDigits: 1 })}M €`;
    if (value >= 1_000) return `${Math.round(value / 1_000)}k €`;
    return `${value} €`;
  }

  /** Formatta una data ISO 'YYYY-MM-DD' in gg mmm aaaa (it). */
  protected formatDate(iso: string): string {
    return new Date(iso + 'T00:00:00').toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}

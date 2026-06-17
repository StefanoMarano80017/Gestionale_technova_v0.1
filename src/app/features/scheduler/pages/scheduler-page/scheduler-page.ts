import { Component, effect, inject, input, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { NotificationService } from '../../../../core/services/notification.service';
import { parseNumericId } from '../../../../core/routing/route-state-sync';
import { AppRoutes } from '../../../../shared/navigation';
import { SchedulerFeature } from '../../components/SchedulerFeature/SchedulerFeature';
import { SchedulerFacadeService } from '../../services/scheduler-facade.service';
import { Employee, Project, SchedulerDisplayMode } from '../../models/index';

/**
 * Pagina instradata Scheduler — punto di sincronizzazione rotta ↔ stato.
 *
 * L'URL è la sorgente di verità della vista (timeline/calendario) e del contesto
 * dipendente:
 *  - `data.view` (`/scheduler/timeline` | `/scheduler/calendar`) → `displayMode` del Facade;
 *  - `:employeeId` (`/scheduler/calendar/:employeeId`) → risorsa focalizzata del calendario;
 *  - `?project=CODE` (contesto cross-feature da Progetti) → filtro commessa.
 *
 * Sincronizzazione bidirezionale: il toggle vista e la scelta del dipendente dalla
 * UI riscrivono l'URL (`replaceUrl`). La validazione dell'id è rinviata finché
 * l'anagrafica non è caricata; un id inesistente emette notifica e reindirizza
 * a `/scheduler/calendar` (resta in vista calendario, come da strategia).
 *
 * Lo Scheduler usa nomi-risorsa internamente: la pagina fa da adapter id↔nome
 * contro l'anagrafica del Facade, mantenendo gli URL numerici e coerenti con le
 * altre feature.
 */
@Component({
  selector: 'app-scheduler-page',
  standalone: true,
  imports: [SchedulerFeature],
  templateUrl: './scheduler-page.html',
  styleUrl: './scheduler-page.css',
})
export class SchedulerPage {
  /** Vista dalla `data` di rotta: 'timeline' | 'calendar'. */
  readonly view = input<string>();
  /** Parametro `/scheduler/calendar/:employeeId` (assente fuori dal contesto dipendente). */
  readonly employeeId = input<string>();
  /** Query param `?project=CODE` (contesto commessa dall'apertura cross-feature). */
  readonly project = input<string>();

  private readonly facade = inject(SchedulerFacadeService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  // Ponti signal sullo stato RxJS del Facade (per la riscrittura dell'URL).
  private readonly employees = toSignal(this.facade.employees$, {
    initialValue: [] as Employee[],
  });
  private readonly projects = toSignal(this.facade.projects$, {
    initialValue: [] as Project[],
  });
  private readonly displayMode = toSignal(this.facade.displayMode$, {
    initialValue: 'scheduler' as SchedulerDisplayMode,
  });
  private readonly calendarResourceName = toSignal(this.facade.calendarResourceName$, {
    initialValue: null as string | null,
  });

  constructor() {
    // ── Rotta → Stato: vista ───────────────────────────────────────────────
    effect(() => {
      const mode: SchedulerDisplayMode = this.view() === 'calendar' ? 'calendar' : 'scheduler';
      untracked(() => this.facade.setDisplayMode(mode));
    });

    // ── Rotta → Stato: dipendente del calendario ──────────────────────────
    effect(() => {
      const raw = this.employeeId();
      const emps = this.employees();

      // Nessun dipendente in rotta → calendario sul default (prima risorsa).
      if (raw == null) {
        untracked(() => this.facade.setCalendarResource(null));
        return;
      }

      // Anagrafica non ancora caricata: rinvia (l'effetto rigira al load).
      if (emps.length === 0) return;

      const id = parseNumericId(raw);
      const employee = id != null ? emps.find((e) => e.id === id) : undefined;
      if (!employee) {
        untracked(() => {
          this.notify.entityNotFound('Dipendente', raw);
          this.facade.setCalendarResource(null);
          this.router.navigate(AppRoutes.scheduler.calendar() as unknown[], {
            replaceUrl: true,
            queryParamsHandling: 'preserve',
          });
        });
        return;
      }

      untracked(() => this.facade.setCalendarResource(employee.name));
    });

    // ── Rotta → Stato: contesto commessa (?project=CODE) ──────────────────
    // Filtro multi-select → applichiamo la singola commessa come whitelist.
    // Read-only: il filtro multi-select non viene riscritto sull'URL (lossy).
    effect(() => {
      const code = this.project();
      if (code == null) return;
      const list = this.projects();
      if (list.length === 0) return; // anagrafica progetti non ancora caricata
      const proj = list.find((p) => p.code === code);
      if (!proj) {
        untracked(() => this.notify.entityNotFound('Progetto', code));
        return;
      }
      untracked(() => this.facade.updateProjectsFilter([proj]));
    });

    // ── Stato → Rotta: vista ───────────────────────────────────────────────
    effect(() => {
      const targetView = this.displayMode() === 'calendar' ? 'calendar' : 'timeline';
      if (this.view() === targetView) return;
      const command =
        targetView === 'calendar' ? AppRoutes.scheduler.calendar() : AppRoutes.scheduler.timeline();
      untracked(() =>
        this.router.navigate(command as unknown[], {
          replaceUrl: true,
          queryParamsHandling: 'preserve',
        }),
      );
    });

    // ── Stato → Rotta: dipendente del calendario ──────────────────────────
    effect(() => {
      if (this.displayMode() !== 'calendar') return;
      const name = this.calendarResourceName();
      const emps = this.employees();
      const raw = this.employeeId();

      const employee = name ? emps.find((e) => e.name === name) : undefined;
      const targetId = employee ? String(employee.id) : null;
      const currentId = raw ?? null;
      if (targetId === currentId) return;

      const command = employee
        ? AppRoutes.scheduler.calendarEmployee(employee.id)
        : AppRoutes.scheduler.calendar();
      untracked(() =>
        this.router.navigate(command as unknown[], {
          replaceUrl: true,
          queryParamsHandling: 'preserve',
        }),
      );
    });
  }
}

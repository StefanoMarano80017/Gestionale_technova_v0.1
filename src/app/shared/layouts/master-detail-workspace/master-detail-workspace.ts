import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';

/**
 * MasterDetailWorkspace — primitiva di layout: split orizzontale master|detail.
 *
 * Completa la famiglia di primitive condivise (`FeatureShell` → toolbar →
 * `ContentStage` → **qui** → `FooterBar`): va proiettata DENTRO `ContentStage`
 * e modella l'unica struttura non ancora catturata, ovvero una colonna "master"
 * (lista/tabella/card) affiancata a un'area "detail" guidata dalla selezione.
 *
 * Risolve SOLO struttura + interazione (selezione, empty-state, responsive):
 * nessuno stato di dominio. Coerente con i guardrail del set (proiezione sopra
 * configurazione, niente mega-componente, solo design token).
 *
 * Slot di proiezione (attributi nudi, come `start`/`end` di FooterBar):
 *  - `master`        → colonna master (la feature decide se mettere ricerca/filtri qui o nella toolbar);
 *  - `detail`        → contenuto di dettaglio, proiettato dalla feature quando c'è una selezione;
 *  - `detail-empty`  → placeholder mostrato quando non c'è selezione (ha un fallback di default).
 *
 * Responsive:
 *  - ≥1024px  split persistente (master a `--mdw-master-width`, detail flessibile);
 *  - <1024px  il detail diventa un drawer overlay da destra con backdrop ("collassa");
 *  - <640px   il drawer è a tutta larghezza.
 *
 * @example
 *   <app-master-detail-workspace
 *     [hasSelection]="facade.hasSelection()"
 *     detailLabel="Scheda dipendente"
 *     (detailClose)="facade.clearSelection()"
 *   >
 *     <app-employee-list master … />
 *     @if (facade.selected(); as emp) {
 *       <app-employee-workspace detail [employee]="emp" />
 *     }
 *     <app-employees-empty-state detail-empty variant="no-selection" />
 *   </app-master-detail-workspace>
 */
@Component({
  selector: 'app-master-detail-workspace',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './master-detail-workspace.html',
  styleUrl: './master-detail-workspace.scss',
  host: {
    class: 'mdw',
    '[class.mdw--has-selection]': 'hasSelection()',
  },
})
export class MasterDetailWorkspace {
  /** C'è un'entità selezionata: mostra `detail` (vs `detail-empty`) e apre il drawer su <1024px. */
  readonly hasSelection = input(false, { transform: booleanAttribute });

  /** Etichetta accessibile dell'area dettaglio (anche titolo logico del drawer). */
  readonly detailLabel = input('Dettaglio');

  /** Richiesta di chiusura del dettaglio (click su backdrop o "indietro" del drawer). */
  readonly detailClose = output<void>();
}

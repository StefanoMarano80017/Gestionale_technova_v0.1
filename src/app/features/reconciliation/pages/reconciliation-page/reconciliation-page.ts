import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ReconciliationMatrix } from '../../components/reconciliation-matrix/reconciliation-matrix';

@Component({
  selector: 'app-reconciliation-page',
  standalone: true,
  imports: [ReconciliationMatrix],
  templateUrl: './reconciliation-page.html',
  styleUrl: './reconciliation-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconciliationPage {}

import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

/**
 * Sottile wrapper su PrimeNG `MessageService`: unico punto da cui l'app emette
 * notifiche toast. Centralizza i messaggi ricorrenti (es. entità non trovata in
 * deep-link) così che testi e severità restino consistenti tra le feature.
 *
 * Il toast globale (`<p-toast />`) vive nel layout principale; `MessageService`
 * è fornito a livello root in `app.config`.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messages = inject(MessageService);

  warn(summary: string, detail?: string): void {
    this.messages.add({ severity: 'warn', summary, detail, life: 5000 });
  }

  info(summary: string, detail?: string): void {
    this.messages.add({ severity: 'info', summary, detail, life: 4000 });
  }

  error(summary: string, detail?: string): void {
    this.messages.add({ severity: 'error', summary, detail, life: 6000 });
  }

  /**
   * Avviso standard per deep-link verso un'entità inesistente. Usato in modo
   * uniforme da tutte le feature (progetti, dipendenti, riconciliazione, scheduler)
   * come parte della strategia centralizzata sui parametri di rotta non validi.
   */
  entityNotFound(entityLabel: string, rawId: string | null | undefined): void {
    this.warn(
      `${entityLabel} non trovato`,
      rawId
        ? `Nessun elemento corrisponde a "${rawId}". Reindirizzato all'elenco.`
        : `Reindirizzato all'elenco.`,
    );
  }
}

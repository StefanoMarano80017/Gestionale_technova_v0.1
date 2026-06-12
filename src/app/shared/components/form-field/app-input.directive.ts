import { Directive } from '@angular/core';

/**
 * Direttiva da applicare a un controllo nativo (input/textarea/select)
 * proiettato dentro <app-form-field>. Marca l'elemento con la classe
 * `app-input`, che lo stile del form-field (ViewEncapsulation.None)
 * usa per dargli bordo/sfondo/stati coerenti col design system.
 *
 * @example
 *   <app-form-field label="Nome" [errorMessage]="err">
 *     <input appInput type="text" [(ngModel)]="name" placeholder="es. Mario" />
 *   </app-form-field>
 */
@Directive({
  selector: '[appInput]',
  standalone: true,
  host: { class: 'app-input' },
})
export class AppInputDirective {}

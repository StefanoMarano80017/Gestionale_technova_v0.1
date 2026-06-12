import { booleanAttribute, Component, Input, ViewEncapsulation } from '@angular/core';

let nextId = 0;

/**
 * Wrapper di campo form: label (uppercase), controllo proiettato via
 * ng-content, testo di hint ed eventuale messaggio di errore.
 * Riferimento visivo: scheduler-toolbar (form/controlli).
 *
 * Stati gestiti: default, focus (:focus-visible del controllo .app-input),
 * error (quando `errorMessage` è valorizzato), disabled (sul controllo).
 *
 * Il controllo nativo proiettato va marcato con la direttiva `appInput`.
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  templateUrl: './form-field.html',
  styleUrl: './form-field.scss',
  host: {
    class: 'app-field',
    '[class.app-field--error]': 'hasError',
    '[class.app-field--required]': 'required',
  },
  // ViewEncapsulation.None: il form-field deve poter stilizzare il controllo
  // NATIVO proiettato (.app-input) e i suoi stati. Con l'incapsulamento
  // Emulated gli attributi _ngcontent non raggiungono il contenuto proiettato
  // dall'esterno. Tutte le classi sono namespacate `app-*` per evitare leak.
  encapsulation: ViewEncapsulation.None,
})
export class AppFormFieldComponent {
  @Input() label?: string;
  @Input() hint?: string;
  @Input() errorMessage?: string;
  @Input({ transform: booleanAttribute }) required = false;

  /** Id univoco per collegare la <label> al controllo proiettato. */
  readonly fieldId = `app-field-${nextId++}`;

  get hasError(): boolean {
    return !!this.errorMessage;
  }
}

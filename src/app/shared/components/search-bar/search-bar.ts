import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  ViewChild,
  booleanAttribute,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { AppButtonComponent } from '../button/button';
import type { AppButtonSize } from '../button/button';

export type SearchBarSize = 'sm' | 'md' | 'lg';
export type SearchBarMode = 'instant' | 'manual';

/**
 * Barra di ricerca condivisa — canonical search input dell'applicazione.
 *
 * Supporta modalità controlled (il parent gestisce `value` reagendo a
 * `valueChange`) e uncontrolled (nessun binding su `value`: lo stato
 * interno mantiene il testo digitato, `search` emette il valore corrente).
 *
 * @example
 *   <!-- Instant, controlled -->
 *   <app-search-bar
 *     [value]="q()"
 *     (valueChange)="q.set($event)"
 *   />
 *
 *   <!-- Manual, with button -->
 *   <app-search-bar
 *     searchMode="manual"
 *     [showSearchButton]="true"
 *     (search)="runSearch($event)"
 *   />
 */
@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [AppButtonComponent],
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppSearchBarComponent {
  // ── Inputs ─────────────────────────────────────────────────────────────

  /** Valore controllato dal parent. Lasciare vuoto per uso uncontrolled. */
  readonly value = input('');

  readonly placeholder = input('Cerca…');

  /** Dimensione del componente (input + icona + bottone). Default: md. */
  readonly size = input<SearchBarSize>('md');

  /**
   * `instant` → emette `search` ad ogni keystroke.
   * `manual`  → emette `search` solo su Enter o click del bottone.
   */
  readonly searchMode = input<SearchBarMode>('instant');

  /** Espande il componente a tutta la larghezza disponibile. */
  readonly fullWidth = input(false, { transform: booleanAttribute });

  /** Mostra uno spinner al posto dell'icona e blocca nuove ricerche. */
  readonly loading = input(false, { transform: booleanAttribute });

  readonly disabled = input(false, { transform: booleanAttribute });

  readonly readonly = input(false, { transform: booleanAttribute });

  /** Mostra il bottone X per svuotare il campo (default: true). */
  readonly showClearButton = input(true, { transform: booleanAttribute });

  /** Mostra il bottone "Cerca" accanto all'input (default: false). */
  readonly showSearchButton = input(false, { transform: booleanAttribute });

  /** Etichetta accessibile per l'input (default: "Cerca"). */
  readonly ariaLabel = input('Cerca');

  /** Id di un elemento descrittivo (aria-describedby). */
  readonly ariaDescribedBy = input('');

  // ── Outputs ────────────────────────────────────────────────────────────

  /** Emesso ad ogni cambiamento del valore (anche in modalità manual). */
  readonly valueChange = output<string>();

  /** Emesso quando la ricerca viene effettivamente avviata. */
  readonly search = output<string>();

  /** Emesso quando il campo viene svuotato tramite il bottone X. */
  readonly clear = output<void>();

  // ── ViewChild ──────────────────────────────────────────────────────────

  @ViewChild('inputEl') private readonly inputEl?: ElementRef<HTMLInputElement>;

  // ── Host bindings ──────────────────────────────────────────────────────

  @HostBinding('attr.data-size') get dataSize() { return this.size(); }
  @HostBinding('class.search-bar--full') get isFullWidth() { return this.fullWidth(); }

  // ── Internal state ─────────────────────────────────────────────────────

  /** Valore visualizzato nell'input (gestito internamente). */
  protected readonly _value = signal('');

  /**
   * Ultimo valore esterno noto — usato per distinguere un aggiornamento
   * esplicito del parent da un eco del proprio `valueChange`.
   * Evita che l'effect sovrascriva il testo digitato dall'utente quando
   * il parent non reagisce a `valueChange` (modalità uncontrolled).
   */
  private _externalValue = '';

  protected readonly buttonSize = computed<AppButtonSize>(() => this.size());

  constructor() {
    effect(() => {
      const external = this.value();
      if (external !== this._externalValue) {
        this._externalValue = external;
        this._value.set(external);
      }
    });
  }

  // ── Handlers ───────────────────────────────────────────────────────────

  protected onInput(v: string): void {
    this._value.set(v);
    this.valueChange.emit(v);
    if (this.searchMode() === 'instant' && !this.loading()) {
      this.search.emit(v);
    }
  }

  protected onEnter(): void {
    if (this.loading()) return;
    this.search.emit(this._value());
  }

  protected onSearchClick(): void {
    if (this.loading()) return;
    this.search.emit(this._value());
  }

  protected onClear(): void {
    this._externalValue = '';
    this._value.set('');
    this.valueChange.emit('');
    this.search.emit('');
    this.clear.emit();
    this.inputEl?.nativeElement.focus();
  }
}

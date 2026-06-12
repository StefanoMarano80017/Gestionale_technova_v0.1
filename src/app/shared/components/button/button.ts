import {
  booleanAttribute,
  Component,
  ElementRef,
  EventEmitter,
  HostBinding,
  HostListener,
  Input,
  Output,
  inject,
} from '@angular/core';

export type AppButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export type AppButtonSize = 'sm' | 'md' | 'lg';

/**
 * Bottone custom, interamente basato sui design token (NON wrappa p-button).
 *
 * Usabile come elemento `<app-button>` (riceve role/tabindex per a11y) o come
 * attributo su un button nativo `<button appButton>` (consigliato: semantica
 * e disabilitazione native). Lo stile è applicato all'host via data-attribute.
 *
 * @example
 *   <button appButton variant="primary" iconLeft="pi-check" (click)="save()">Salva</button>
 *   <app-button variant="ghost" size="sm" [loading]="busy">Annulla</app-button>
 */
@Component({
  selector: 'app-button, button[appButton]',
  standalone: true,
  templateUrl: './button.html',
  styleUrl: './button.scss',
})
export class AppButtonComponent {
  @Input() variant: AppButtonVariant = 'primary';
  @Input() size: AppButtonSize = 'md';
  @Input({ transform: booleanAttribute }) loading = false;
  /** Classe icona completa (es. 'pi pi-check' oppure 'fa-solid fa-ellipsis'). */
  @Input() iconLeft?: string;
  @Input({ transform: booleanAttribute }) disabled = false;
  /** Bottone solo-icona: quadrato, senza label (usare con `iconLeft` + `ariaLabel`). */
  @Input({ transform: booleanAttribute }) iconOnly = false;
  /** Etichetta accessibile (necessaria per i bottoni solo-icona). */
  @Input() ariaLabel?: string;

  /** Emesso al click quando non disabilitato/loading (utile in forma elemento). */
  @Output() clicked = new EventEmitter<MouseEvent>();

  private readonly el: ElementRef<HTMLElement> = inject(ElementRef);

  /** true quando usato come <app-button> (non come <button appButton>). */
  private get isCustomElement(): boolean {
    return this.el.nativeElement.tagName.toLowerCase() === 'app-button';
  }

  private get isInert(): boolean {
    return this.disabled || this.loading;
  }

  @HostBinding('class.app-btn')       readonly hostClass = true;
  @HostBinding('attr.data-variant')   get dataVariant() { return this.variant; }
  @HostBinding('attr.data-size')      get dataSize() { return this.size; }
  @HostBinding('class.is-loading')    get isLoadingClass() { return this.loading; }
  @HostBinding('class.is-icon-only')  get isIconOnly() { return this.iconOnly; }
  @HostBinding('attr.aria-busy')      get ariaBusy() { return this.loading ? 'true' : null; }
  @HostBinding('attr.aria-label')     get ariaLabelAttr() { return this.ariaLabel ?? null; }

  // Forma <button>: usa l'attributo `disabled` nativo (blocca click/focus).
  @HostBinding('attr.disabled') get nativeDisabled() {
    return this.isInert && !this.isCustomElement ? '' : null;
  }
  // Forma <app-button>: niente disabled nativo → aria-disabled + role/tabindex.
  @HostBinding('attr.aria-disabled') get ariaDisabled() {
    return this.isInert && this.isCustomElement ? 'true' : null;
  }
  @HostBinding('attr.role') get role() {
    return this.isCustomElement ? 'button' : null;
  }
  @HostBinding('attr.tabindex') get tabindex() {
    if (!this.isCustomElement) return null;
    return this.isInert ? '-1' : '0';
  }

  @HostListener('click', ['$event'])
  onClick(ev: MouseEvent) {
    if (this.isInert) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }
    this.clicked.emit(ev);
  }

  // Solo per la forma elemento: replica l'attivazione da tastiera del button.
  @HostListener('keydown', ['$event'])
  onKeydown(ev: KeyboardEvent) {
    if (!this.isCustomElement || this.isInert) return;
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      this.el.nativeElement.click();
    }
  }
}

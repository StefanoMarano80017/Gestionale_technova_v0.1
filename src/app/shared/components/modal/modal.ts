import {
  booleanAttribute,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  OnChanges,
  SimpleChanges,
} from '@angular/core';

export type AppModalSize = 'sm' | 'md' | 'lg' | 'full';

let nextId = 0;

/**
 * Dialog modale centrale con backdrop, focus-trap e chiusura via Escape/backdrop.
 * NB: nell'app non esiste oggi alcun dialog vero (gli overlay sono p-popover);
 * questo componente copre il caso "modale centrale".
 *
 * Slot: `[modal-header]` (fallback su `title`), `[modal-body]`, `[modal-footer]`.
 * Lo stato `isOpen` è controllato dal genitore; alla chiusura emette `closed`.
 *
 * @example
 *   <app-modal [isOpen]="open" title="Conferma" (closed)="open = false">
 *     <div modal-body>Sei sicuro?</div>
 *     <div modal-footer>
 *       <button appButton variant="ghost" (click)="open = false">Annulla</button>
 *       <button appButton variant="danger" (click)="confirm()">Elimina</button>
 *     </div>
 *   </app-modal>
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  templateUrl: './modal.html',
  styleUrl: './modal.scss',
})
export class AppModalComponent implements OnChanges {
  @Input({ transform: booleanAttribute }) isOpen = false;
  @Input() title?: string;
  @Input() size: AppModalSize = 'md';
  @Input({ transform: booleanAttribute }) closeOnBackdrop = true;
  @Input({ transform: booleanAttribute }) closeOnEscape = true;

  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialog') private dialogRef?: ElementRef<HTMLElement>;

  readonly titleId = `app-modal-title-${nextId++}`;

  private previouslyFocused: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']) {
      if (this.isOpen) this.handleOpen();
      else this.restoreFocus();
    }
  }

  /** Chiede la chiusura: emette `closed`, il genitore aggiorna `isOpen`. */
  close(): void {
    this.closed.emit();
  }

  onBackdropClick(): void {
    if (this.closeOnBackdrop) this.close();
  }

  onKeydown(ev: KeyboardEvent): void {
    if (ev.key === 'Escape' && this.closeOnEscape) {
      ev.preventDefault();
      this.close();
      return;
    }
    if (ev.key === 'Tab') this.trapFocus(ev);
  }

  private handleOpen(): void {
    this.previouslyFocused = document.activeElement as HTMLElement | null;
    // Il dialog viene reso dopo il change detection: rinviamo il focus.
    setTimeout(() => {
      const dlg = this.dialogRef?.nativeElement;
      if (!dlg) return;
      const focusable = this.getFocusable(dlg);
      (focusable[0] ?? dlg).focus();
    });
  }

  private restoreFocus(): void {
    this.previouslyFocused?.focus?.();
    this.previouslyFocused = null;
  }

  private getFocusable(root: HTMLElement): HTMLElement[] {
    const sel =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(root.querySelectorAll<HTMLElement>(sel)).filter(
      (el) => el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement,
    );
  }

  private trapFocus(ev: KeyboardEvent): void {
    const dlg = this.dialogRef?.nativeElement;
    if (!dlg) return;
    const focusable = this.getFocusable(dlg);
    if (!focusable.length) {
      ev.preventDefault();
      dlg.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (ev.shiftKey && active === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && active === last) {
      ev.preventDefault();
      first.focus();
    }
  }
}

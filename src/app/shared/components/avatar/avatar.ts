import { booleanAttribute, Component, Input } from '@angular/core';

export type AppAvatarSize = 'xs' | 'sm' | 'md' | 'lg';
export type AppAvatarStatus = 'online' | 'offline' | 'busy';

/**
 * Avatar con iniziali (o immagine) e colore di sfondo DETERMINISTICO derivato
 * dal nome: hash del nome → indice in una palette di token --p-*-500 (quindi
 * tema-aware, nessun colore hardcodato). Opzionale: nome a fianco e indicatore
 * di stato online/offline/busy.
 *
 * @example
 *   <app-avatar name="Mario Rossi" size="md" status="online" showName />
 */
@Component({
  selector: 'app-avatar',
  standalone: true,
  templateUrl: './avatar.html',
  styleUrl: './avatar.scss',
})
export class AppAvatarComponent {
  @Input() name: string | null = null;
  @Input() imageUrl?: string | null;
  @Input() size: AppAvatarSize = 'md';
  @Input({ transform: booleanAttribute }) showName = false;
  @Input() status: AppAvatarStatus | null = null;
  @Input({ transform: booleanAttribute }) selected = false;
  
  /** Iniziali: primo + ultimo token del nome (max 2 caratteri). */
  get initials(): string {
    const n = (this.name ?? '').trim();
    if (!n) return '?';
    const parts = n.split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
    return (first + last).toUpperCase() || '?';
  }

}

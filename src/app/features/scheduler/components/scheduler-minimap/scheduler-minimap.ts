import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { TimelineMinimapVM } from '../../models/index';

@Component({
  selector: 'app-scheduler-minimap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scheduler-minimap.html',
  styleUrl: './scheduler-minimap.css',
})
export class SchedulerMinimap {
  @Input() minimap: TimelineMinimapVM | null = null;
  @Input() viewLeftPct = 0;
  @Input() viewWidthPct = 100;
  @Input() height = 64;

  @Output() seek = new EventEmitter<number>(); // fraction 0-1
  @Output() hide = new EventEmitter<void>();

  private dragging = false;

  onPointerDown(ev: PointerEvent): void {
    const onWindow = (ev.target as HTMLElement).classList.contains('ts-mini__view');
    if (onWindow) {
      this.dragging = true;
      (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    }
    this.emitSeek(ev);
  }

  onPointerMove(ev: PointerEvent): void {
    if (this.dragging) this.emitSeek(ev);
  }

  onPointerUp(ev: PointerEvent): void {
    if (this.dragging) {
      this.dragging = false;
      try {
        (ev.currentTarget as HTMLElement).releasePointerCapture(ev.pointerId);
      } catch {
        /* pointer già rilasciato */
      }
    }
  }

  private emitSeek(ev: PointerEvent): void {
    const rect = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width <= 0) return;
    const fraction = (ev.clientX - rect.left) / rect.width;
    this.seek.emit(Math.min(1, Math.max(0, fraction)));
  }
}

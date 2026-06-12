import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';

import { AppButtonComponent } from '../button/button';

import { AppButtonSize } from '../button/button';

@Component({
  selector: 'app-split-button',
  imports: [AppButtonComponent],
  standalone: true,
  templateUrl: './splitButton.html',
  styleUrl: './splitButton.scss',
})
export class SplitButtonComponent {
  @Input() icon?: string;

  @Input() disabled = false;
  @Input() rotateOnExpand = false;

  @Input() ariaLabel?: string;
  @Input() title?: string;

  @Input() size: AppButtonSize = 'sm';

  @Output() leftClick = new EventEmitter<MouseEvent>();
  @Output() rightClick = new EventEmitter<MouseEvent>();

  isRotated = false;

  @HostBinding('attr.data-size')
  get dataSize() {
    return this.size;
  }

  onLeftClick(event: MouseEvent) {
    if (this.disabled) return;
    this.leftClick.emit(event);
  }

  onRightClick(event: MouseEvent): void {
    if (this.disabled) return;

    if (this.rotateOnExpand) {
      this.isRotated = !this.isRotated;
    }

    this.rightClick.emit(event);
  }
}

/**
 * Barrel della libreria di componenti UI condivisi (standalone, Angular 21).
 *
 * Architettura: NESSUN NgModule/SharedModule. Ogni componente è
 * `standalone: true` e va importato negli `imports: []` del componente consumer.
 *
 * Uso:
 *   import { AppButtonComponent, AppTagComponent } from '../../shared';
 *   @Component({ imports: [AppButtonComponent, AppTagComponent], ... })
 *
 * In alternativa, spalmare l'array di convenienza SHARED_UI:
 *   import { SHARED_UI } from '../../shared';
 *   @Component({ imports: [...SHARED_UI], ... })
 */
import { AppFormFieldComponent } from './components/form-field/form-field';
import { AppInputDirective } from './components/form-field/app-input.directive';
import { AppButtonComponent } from './components/button/button';
import { AppAvatarComponent } from './components/avatar/avatar';
import { AppModalComponent } from './components/modal/modal';
import { AppTagComponent } from './components/tag/tag';

export { AppFormFieldComponent } from './components/form-field/form-field';
export { AppInputDirective } from './components/form-field/app-input.directive';
export { AppButtonComponent } from './components/button/button';
export type { AppButtonVariant, AppButtonSize } from './components/button/button';
export { AppAvatarComponent } from './components/avatar/avatar';
export type { AppAvatarSize, AppAvatarStatus } from './components/avatar/avatar';
export { AppModalComponent } from './components/modal/modal';
export type { AppModalSize } from './components/modal/modal';
export { AppTagComponent } from './components/tag/tag';
export type { AppTagColor } from './components/tag/tag';

/** Tutti i componenti/direttive shared, pronti da spalmare in `imports: []`. */
export const SHARED_UI = [
  AppFormFieldComponent,
  AppInputDirective,
  AppButtonComponent,
  AppAvatarComponent,
  AppModalComponent,
  AppTagComponent,
] as const;

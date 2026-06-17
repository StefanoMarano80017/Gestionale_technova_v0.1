import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PasswordModule } from 'primeng/password';

import { AppNavigationService } from '../../../../shared/navigation';
import { AuthService } from '../../../../core/services/auth.service';
import { ThemeToggle } from '../../../../shared/components/theme-toggle/theme-toggle';
import {
  AppFormFieldComponent,
  AppInputDirective,
  AppButtonComponent,
} from '../../../../shared';
import { LoginOrbsShader } from './login-orbs.shader';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    FormsModule,
    PasswordModule,
    ThemeToggle,
    AppFormFieldComponent,
    AppInputDirective,
    AppButtonComponent,
  ],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
})
export class LoginPage implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('shaderCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly auth = inject(AuthService);
  private readonly nav = inject(AppNavigationService);

  private orbsShader = new LoginOrbsShader();
  private readonly resizeHandler = () => this.onResize();

  username = '';
  password = '';
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.nav.toDashboard();
    }
  }

  ngAfterViewInit(): void {
    this.onResize();
    const canvas = this.canvasRef.nativeElement;
    this.orbsShader.init(canvas);
    window.addEventListener('resize', this.resizeHandler);
  }

  ngOnDestroy(): void {
    this.orbsShader.destroy();
    window.removeEventListener('resize', this.resizeHandler);
  }

  onSubmit(): void {
    if (!this.username.trim() || !this.password.trim()) return;

    this.loading = true;
    this.errorMessage = '';

    this.username = this.username.trim();

    this.auth.login({ username: this.username, password: this.password }).subscribe({
      next: () => this.nav.toDashboard(),
      error: (err: Error) => {
        this.loading = false;
        this.errorMessage = err.message;
      },
    });
  }

  onCanvasMouseMove(event: MouseEvent): void {
    this.orbsShader.onMouseMove(event.offsetX, event.offsetY);
  }

  onCanvasMouseLeave(): void {
    this.orbsShader.onMouseLeave();
  }

  private onResize(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
}

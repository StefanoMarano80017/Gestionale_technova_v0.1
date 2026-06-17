import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { delay, map, tap } from 'rxjs/operators';

import { AppRoutes } from '../../shared/navigation';

export interface AuthUser {
  username: string;
  displayName: string;
  role: string;
}

interface Credentials {
  username: string;
  password: string;
}

const MOCK_USERS: (Credentials & AuthUser)[] = [
  { username: 'admin', password: 'admin123', displayName: 'Admin TechNova', role: 'admin' },
  { username: 'user',  password: 'user123',  displayName: 'Utente Standard', role: 'user'  },
];

const SESSION_KEY = 'tn-auth-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly userSubject = new BehaviorSubject<AuthUser | null>(this.restoreSession());

  readonly user$ = this.userSubject.asObservable();
  readonly isAuthenticated$ = this.user$.pipe(map(Boolean));

  private restoreSession(): AuthUser | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }

  login(credentials: Credentials): Observable<AuthUser> {
    const match = MOCK_USERS.find(
      u => u.username === credentials.username && u.password === credentials.password
    );

    if (!match) {
      return new Observable<AuthUser>(subscriber => {
        const t = setTimeout(
          () => subscriber.error(new Error('Username o password non validi')),
          800
        );
        return () => clearTimeout(t);
      });
    }

    const user: AuthUser = {
      username: match.username,
      displayName: match.displayName,
      role: match.role,
    };

    return of(user).pipe(
      delay(800),
      tap(u => {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(u));
        this.userSubject.next(u);
      })
    );
  }

  logout(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this.userSubject.next(null);
    this.router.navigate(AppRoutes.auth.login() as unknown[]);
  }

  isAuthenticated(): boolean {
    return !!this.userSubject.value;
  }

  getUser(): AuthUser | null {
    return this.userSubject.value;
  }
}

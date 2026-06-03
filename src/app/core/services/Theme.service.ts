import { Injectable, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

type ThemePreference = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly darkClass = 'app-dark';
  private readonly storageKey = 'theme-preference';

  private mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  constructor(@Inject(DOCUMENT) private document: Document) {
    this.initTheme();

    // ascolta cambiamenti del tema di sistema
    this.mediaQuery.addEventListener('change', () => {
      const preference = this.getPreference();

      // aggiorna automaticamente solo se è in modalità system
      if (preference === 'system') {
        this.applyTheme(this.mediaQuery.matches);
      }
    });
  }

  private initTheme(): void {
    const preference = this.getPreference();

    if (preference === 'dark') {
      this.applyTheme(true);
    } else if (preference === 'light') {
      this.applyTheme(false);
    } else {
      // system
      this.applyTheme(this.mediaQuery.matches);
    }
  }

  private applyTheme(isDark: boolean): void {
    this.document.documentElement.classList.toggle(
      this.darkClass,
      isDark
    );
  }

  setTheme(theme: ThemePreference): void {
    localStorage.setItem(this.storageKey, theme);

    if (theme === 'dark') {
      this.applyTheme(true);
    } else if (theme === 'light') {
      this.applyTheme(false);
    } else {
      this.applyTheme(this.mediaQuery.matches);
    }
  }

  toggleTheme(): void{
    if(localStorage.getItem(this.storageKey) == 'dark'){
      this.setTheme('light');
    } else{
      this.setTheme('dark');
    }
  }

  getPreference(): ThemePreference {
    return (
      (localStorage.getItem(this.storageKey) as ThemePreference) || 'system'
    );
  }

  isDark(): boolean {
    return this.document.documentElement.classList.contains(this.darkClass);
  }
}
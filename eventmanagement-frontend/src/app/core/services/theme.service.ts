import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { browserStorage } from './browser-storage';

export type ThemePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'aiac.theme';

/**
 * Owns the colour theme. The explicit choice is persisted and reflected as
 * `data-theme` on `<html>`; "system" removes the attribute so the
 * `prefers-color-scheme` media query decides.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly preference = signal<ThemePreference>(this.readPreference());
  readonly isDark = computed(() =>
    this.preference() === 'system' ? this.systemDark() : this.preference() === 'dark',
  );

  constructor() {
    this.media?.addEventListener?.('change', (event) => this.systemDark.set(event.matches));

    effect(() => {
      const preference = this.preference();
      const root = this.document.documentElement;
      if (preference === 'system') {
        delete root.dataset['theme'];
        browserStorage.remove(STORAGE_KEY);
      } else {
        root.dataset['theme'] = preference;
        browserStorage.set(STORAGE_KEY, preference);
      }
    });
  }

  toggle(): void {
    this.preference.set(this.isDark() ? 'light' : 'dark');
  }

  private readPreference(): ThemePreference {
    const stored = browserStorage.get(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  }
}

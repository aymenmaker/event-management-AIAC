import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
  /** Display time in milliseconds before the toast auto-dismisses. */
  duration: number;
  /** True while the exit animation plays. */
  leaving?: boolean;
}

const DEFAULT_DURATION = 4500;
const EXIT_ANIMATION_MS = 220;

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly items = signal<Toast[]>([]);
  private nextId = 0;

  show(message: string, type: ToastType = 'success', duration = DEFAULT_DURATION): void {
    const id = ++this.nextId;
    this.items.update((items) => [...items, { id, type, message, duration }]);
    setTimeout(() => this.dismiss(id), duration);
  }

  dismiss(id: number): void {
    const target = this.items().find((item) => item.id === id);
    if (!target || target.leaving) return;
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, leaving: true } : item)),
    );
    setTimeout(
      () => this.items.update((items) => items.filter((item) => item.id !== id)),
      EXIT_ANIMATION_MS,
    );
  }
}

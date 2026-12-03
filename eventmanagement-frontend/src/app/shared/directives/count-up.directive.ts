import { DestroyRef, Directive, ElementRef, effect, inject, input } from '@angular/core';

const DURATION_MS = 900;

/**
 * Animates a number from its previous value to the bound value with an
 * ease-out curve. Falls back to an instant update when the user prefers
 * reduced motion or `requestAnimationFrame` is unavailable (tests, SSR).
 *
 * Usage: `<strong [appCountUp]="total()"></strong>`
 */
@Directive({ selector: '[appCountUp]' })
export class CountUpDirective {
  readonly appCountUp = input.required<number>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly formatter = new Intl.NumberFormat('fr-FR');
  private current = 0;
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
    effect(() => this.animateTo(this.appCountUp() ?? 0));
  }

  private animateTo(target: number): void {
    this.cancel();
    const view = this.element.ownerDocument?.defaultView;
    const reduceMotion = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    if (reduceMotion || typeof view?.requestAnimationFrame !== 'function') {
      this.render(target);
      return;
    }

    const from = this.current;
    const start = view.performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.render(Math.round(from + (target - from) * eased));
      if (progress < 1) this.frame = view.requestAnimationFrame(step);
    };
    this.frame = view.requestAnimationFrame(step);
  }

  private render(value: number): void {
    this.current = value;
    this.element.textContent = this.formatter.format(value);
  }

  private cancel(): void {
    if (this.frame) this.element.ownerDocument?.defaultView?.cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}

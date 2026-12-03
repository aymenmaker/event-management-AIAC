import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CountUpDirective } from '../directives/count-up.directive';
import { IconComponent, IconName } from './icon.component';

@Component({
  selector: 'app-stat-card',
  imports: [IconComponent, CountUpDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="stat-card">
      <span class="stat-icon"><app-icon [name]="icon()" /></span>
      <div>
        <strong [appCountUp]="value()"></strong>
        <h2>{{ label() }}</h2>
        @if (context()) {
          <p>{{ context() }}</p>
        }
      </div>
      <span class="glow" aria-hidden="true"></span>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .stat-card {
      position: relative;
      height: 100%;
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      padding: 1.2rem;
      overflow: hidden;
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: var(--radius);
      box-shadow: var(--shadow-sm);
      transition:
        transform var(--duration) var(--ease-out),
        box-shadow var(--duration) var(--ease-out),
        border-color var(--duration) ease;
    }
    .stat-card:hover {
      transform: translateY(-3px);
      border-color: var(--aiac-border-strong);
      box-shadow: var(--shadow);
    }
    .stat-card::before {
      content: '';
      position: absolute;
      inset: 0 0 auto;
      height: 3px;
      background: var(--sky-gradient);
      transform-origin: left;
      animation: grow-x 0.9s var(--ease-out) both 0.25s;
    }
    .glow {
      position: absolute;
      right: -40px;
      top: -40px;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      background: radial-gradient(
        circle,
        color-mix(in srgb, var(--aiac-sky) 22%, transparent),
        transparent 70%
      );
      transition: transform 0.6s var(--ease-out);
      pointer-events: none;
    }
    .stat-card:hover .glow {
      transform: scale(1.4);
    }
    .stat-icon {
      display: grid;
      place-items: center;
      flex: 0 0 auto;
      width: 46px;
      height: 46px;
      border-radius: 14px;
      color: #fff;
      background: var(--brand-gradient);
      box-shadow: 0 8px 18px rgba(18, 63, 115, 0.25);
    }
    strong {
      display: block;
      font-family: var(--font-display);
      font-size: 1.85rem;
      font-weight: 800;
      line-height: 1;
      color: var(--aiac-heading);
      font-variant-numeric: tabular-nums;
    }
    h2 {
      margin: 0.45rem 0 0;
      font-family: var(--font-sans);
      font-size: 0.9rem;
      font-weight: 650;
      letter-spacing: 0;
      color: var(--aiac-text);
    }
    p {
      margin: 0.15rem 0 0;
      font-size: 0.76rem;
      color: var(--aiac-muted);
    }
  `,
})
export class StatCardComponent {
  readonly icon = input.required<IconName>();
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  readonly context = input('');
}

@Component({
  selector: 'app-quick-action-card',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="link()" class="quick-action">
      <span class="icon"><app-icon [name]="icon()" /></span>
      <div>
        <strong>{{ title() }}</strong>
        @if (description()) {
          <small>{{ description() }}</small>
        }
      </div>
      <b aria-hidden="true">→</b>
    </a>
  `,
  styles: `
    .quick-action {
      height: 100%;
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 0.8rem;
      padding: 0.95rem;
      text-decoration: none;
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: 14px;
      transition:
        transform var(--duration) var(--ease-out),
        box-shadow var(--duration) var(--ease-out),
        border-color var(--duration) ease;
    }
    .quick-action:hover {
      transform: translateY(-2px);
      border-color: var(--aiac-border-strong);
      box-shadow: var(--shadow);
    }
    .icon {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 11px;
      color: var(--aiac-accent);
      background: var(--aiac-light-blue);
    }
    strong,
    small {
      display: block;
    }
    strong {
      font-size: 0.88rem;
      color: var(--aiac-heading);
    }
    small {
      margin-top: 0.1rem;
      color: var(--aiac-muted);
    }
    b {
      color: var(--aiac-sky);
      transition: transform var(--duration) var(--ease-out);
    }
    .quick-action:hover b {
      transform: translateX(4px);
    }
  `,
})
export class QuickActionCardComponent {
  readonly icon = input.required<IconName>();
  readonly title = input.required<string>();
  readonly description = input('');
  readonly link = input.required<string>();
}

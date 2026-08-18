import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent, IconName } from './icon.component';

@Component({
  selector: 'app-stat-card',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<article class="stat-card">
    <span class="stat-icon"><app-icon [name]="icon()" /></span>
    <div><strong>{{ value() }}</strong><h2>{{ label() }}</h2>@if (context()) { <p>{{ context() }}</p> }</div>
  </article>`,
  styles: [`
    .stat-card{height:100%;display:flex;gap:1rem;align-items:flex-start;padding:1.15rem;background:#fff;border:1px solid var(--aiac-border);border-radius:var(--radius);box-shadow:0 5px 18px rgba(11,31,58,.055)}
    .stat-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:11px;background:var(--aiac-light-blue);color:var(--aiac-blue)}
    strong{display:block;color:var(--aiac-navy);font-size:1.65rem;line-height:1}h2{font-size:.9rem;margin:.38rem 0 0;color:var(--aiac-text)}p{font-size:.76rem;color:var(--aiac-muted);margin:.2rem 0 0}
  `],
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
  template: `<a [routerLink]="link()" class="quick-action">
    <span><app-icon [name]="icon()" /></span><div><strong>{{ title() }}</strong>@if(description()){<small>{{ description() }}</small>}</div><b aria-hidden="true">→</b>
  </a>`,
  styles: [`
    .quick-action{height:100%;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.75rem;padding:.9rem;text-decoration:none;border:1px solid var(--aiac-border);border-radius:12px;background:#fff;transition:.18s}
    .quick-action:hover{border-color:#aac6df;box-shadow:0 7px 20px rgba(11,31,58,.08);transform:translateY(-1px)}span{display:grid;place-items:center;width:36px;height:36px;border-radius:9px;background:var(--aiac-light-blue);color:var(--aiac-blue)}strong,small{display:block}strong{font-size:.86rem;color:var(--aiac-navy)}small{color:var(--aiac-muted);margin-top:.1rem}b{color:var(--aiac-sky)}
  `],
})
export class QuickActionCardComponent {
  readonly icon = input.required<IconName>();
  readonly title = input.required<string>();
  readonly description = input('');
  readonly link = input.required<string>();
}

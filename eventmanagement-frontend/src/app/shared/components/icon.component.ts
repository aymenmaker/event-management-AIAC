import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'calendar'
  | 'chevron-down'
  | 'clock'
  | 'dashboard'
  | 'event'
  | 'logout'
  | 'menu'
  | 'participation'
  | 'plus'
  | 'refresh'
  | 'reservation'
  | 'room'
  | 'search'
  | 'users';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      @switch (name()) {
        @case ('dashboard') { <path d="M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-3H4v3Zm10-13h6V4h-6v3Z" /> }
        @case ('users') { <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/> }
        @case ('room') { <path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16M9 21V8h6v13M3 21h18"/><path d="M12 14h.01"/> }
        @case ('reservation') { <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h.01M12 15h.01M16 15h.01"/> }
        @case ('event') { <path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="m9 16 2 2 4-5"/> }
        @case ('participation') { <circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.3 2.3 4.7-5"/> }
        @case ('plus') { <path d="M12 5v14M5 12h14"/> }
        @case ('refresh') { <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/> }
        @case ('logout') { <path d="M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/> }
        @case ('menu') { <path d="M4 7h16M4 12h16M4 17h16"/> }
        @case ('chevron-down') { <path d="m6 9 6 6 6-6"/> }
        @case ('search') { <circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/> }
        @case ('clock') { <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/> }
        @default { <rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/> }
      }
    </svg>
  `,
  styles: [':host{display:inline-flex;width:1.25rem;height:1.25rem;flex:0 0 auto}svg{width:100%;height:100%}'],
})
export class IconComponent {
  readonly name = input.required<IconName>();
}

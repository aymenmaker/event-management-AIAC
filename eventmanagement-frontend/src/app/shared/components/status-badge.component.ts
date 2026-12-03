import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Tone = 'warning' | 'success' | 'danger' | 'info' | 'neutral';

interface BadgeMeta {
  label: string;
  tone: Tone;
  icon: string;
  /** Live states get a pulsing indicator. */
  live?: boolean;
}

const META: Record<string, BadgeMeta> = {
  PENDING: { label: 'En attente', tone: 'warning', icon: '▷', live: true },
  APPROVED: { label: 'Approuvée', tone: 'success', icon: '✓' },
  REJECTED: { label: 'Refusée', tone: 'danger', icon: '×' },
  CONFIRMED: { label: 'Confirmé', tone: 'info', icon: '✓' },
  UPCOMING: { label: 'Confirmé', tone: 'info', icon: '✓' },
  ONGOING: { label: 'En cours', tone: 'warning', icon: '●', live: true },
  COMPLETED: { label: 'Terminé', tone: 'neutral', icon: '—' },
  CANCELLED: { label: 'Annulé', tone: 'danger', icon: '×' },
  ACTIVE: { label: 'Active', tone: 'success', icon: '●' },
  INACTIVE: { label: 'Inactive', tone: 'neutral', icon: '○' },
  ACCOUNT_ACTIVE: { label: 'Actif', tone: 'success', icon: '●' },
  ACCOUNT_INACTIVE: { label: 'Inactif', tone: 'neutral', icon: '○' },
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'badge ' + meta().tone" [class.live]="meta().live"
    ><span class="icon" aria-hidden="true">{{ meta().icon }}</span
    >{{ meta().label }}</span
  >`,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.28rem 0.65rem;
      border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
      border-radius: var(--radius-pill);
      font-size: 0.74rem;
      font-weight: 750;
      white-space: nowrap;
      animation: scale-in 0.3s var(--ease-out) both;
    }
    .icon {
      font-size: 0.7rem;
      line-height: 1;
    }
    .live .icon {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      font-size: 0;
      background: currentColor;
      animation: pulse-ring 1.6s ease-out infinite;
    }
    .warning {
      color: var(--tone-warning-fg);
      background: var(--tone-warning-bg);
    }
    .success {
      color: var(--tone-success-fg);
      background: var(--tone-success-bg);
    }
    .danger {
      color: var(--tone-danger-fg);
      background: var(--tone-danger-bg);
    }
    .info {
      color: var(--tone-info-fg);
      background: var(--tone-info-bg);
    }
    .neutral {
      color: var(--tone-neutral-fg);
      background: var(--tone-neutral-bg);
    }
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly meta = computed<BadgeMeta>(
    () => META[this.status()] ?? { label: this.status(), tone: 'neutral', icon: '•' },
  );
}

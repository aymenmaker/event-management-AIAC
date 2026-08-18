import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const META: Record<string, { label: string; tone: string; icon: string }> = {
  PENDING: { label: 'En attente', tone: 'warning', icon: '▷' },
  APPROVED: { label: 'Approuvée', tone: 'success', icon: '✓' },
  REJECTED: { label: 'Refusée', tone: 'danger', icon: '×' },
  CONFIRMED: { label: 'Confirmé', tone: 'info', icon: '✓' },
  UPCOMING: { label: 'Confirmé', tone: 'info', icon: '✓' },
  ONGOING: { label: 'En cours', tone: 'warning', icon: '●' },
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
  template: `<span class="badge" [class]="'badge ' + meta().tone"><span aria-hidden="true">{{ meta().icon }}</span>{{ meta().label }}</span>`,
  styles: [`.badge{display:inline-flex;align-items:center;gap:.35rem;border-radius:999px;padding:.28rem .62rem;font-size:.75rem;font-weight:800;white-space:nowrap}.warning{color:#8a5600;background:#fff4d6}.success{color:var(--aiac-success);background:#e7f7ef}.danger{color:var(--aiac-danger);background:#fdecea}.info{color:var(--aiac-blue);background:var(--aiac-light-blue)}.neutral{color:#556274;background:#edf1f5}`],
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly meta = computed(() => META[this.status()] ?? { label: this.status(), tone: 'neutral', icon: '•' });
}

import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { mapApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { Event, Participation, Reservation } from '../../core/models/api.models';
import {
  EventService,
  ParticipationService,
  ReservationService,
} from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { EventCardComponent } from '../../shared/components/event-card.component';
import { IconComponent, IconName } from '../../shared/components/icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PageHeaderComponent, ViewStateComponent } from '../../shared/components/ui.component';
import { availableEvents, canParticipate, organizedEvents } from './event-participation.policy';

interface MemberAction {
  title: string;
  description: string;
  link: string;
  icon: IconName;
}

@Component({
  selector: 'app-member-dashboard',
  imports: [
    DatePipe,
    RouterLink,
    PageHeaderComponent,
    ViewStateComponent,
    EventCardComponent,
    IconComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <app-page-header
      [title]="'Bonjour ' + (auth.user()?.firstName ?? '')"
      subtitle="Retrouvez vos événements, réservations et participations en un coup d’œil."
      eyebrow="Mon espace"
    >
      <a class="btn btn-primary primary-cta" routerLink="/member/reservations/new"
        ><app-icon name="plus" />Nouvelle demande de réservation</a
      >
    </app-page-header>
    <app-view-state [loading]="loading()" [error]="error()" (retry)="load()" />
    @if (!loading() && !error()) {
      <section class="action-grid" aria-label="Actions principales">
        @for (action of actions; track action.link) {
          <a class="action-card" [routerLink]="action.link"
            ><span class="action-icon"><app-icon [name]="action.icon" /></span>
            <div>
              <h2>{{ action.title }}</h2>
              <p>{{ action.description }}</p>
            </div>
            <span class="arrow" aria-hidden="true">→</span></a
          >
        }
      </section>

      <section class="member-section">
        <div class="section-head">
          <div>
            <span class="eyebrow">À découvrir</span>
            <h2>Événements à venir</h2>
            <p>Les prochains événements auxquels vous pouvez participer.</p>
          </div>
          <a class="text-link" routerLink="/member/events"
            >Voir tous les événements <span aria-hidden="true">→</span></a
          >
        </div>
        @if (nextAvailable().length) {
          <div class="events-grid">
            @for (event of nextAvailable(); track event.id) {
              <app-event-card
                [event]="event"
                [canJoin]="canJoin(event)"
                [joined]="joinedIds().has(event.id)"
                [busy]="busyId() === event.id"
                (participate)="join(event)"
              />
            }
          </div>
        } @else {
          <div class="soft-empty">
            <app-icon name="event" />
            <div>
              <strong>Aucun événement disponible pour le moment</strong>
              <p>Revenez bientôt pour découvrir les prochaines activités.</p>
            </div>
          </div>
        }
      </section>

      <section class="member-section recent-section">
        <div class="section-head">
          <div>
            <span class="eyebrow">Suivi</span>
            <h2>Mes demandes récentes</h2>
            <p>Le statut de vos trois dernières demandes.</p>
          </div>
          <a class="text-link" routerLink="/member/reservations"
            >Voir toutes mes réservations <span aria-hidden="true">→</span></a
          >
        </div>
        @if (recentReservations().length) {
          <div class="request-cards">
            @for (item of recentReservations(); track item.id) {
              <article class="request-card">
                <div class="request-top">
                  <span class="request-icon"><app-icon name="reservation" /></span
                  ><app-status-badge [status]="item.status" />
                </div>
                <h3>{{ item.eventTitle || 'Événement sans titre' }}</h3>
                <dl>
                  <div>
                    <dt>Type demandé</dt>
                    <dd>{{ item.requestedRoomType }}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{{ item.requestedDate | date: 'dd MMM yyyy' : '' : 'fr-FR' }}</dd>
                  </div>
                </dl>
                <p
                  class="request-result"
                  [class.approved]="item.status === 'APPROVED'"
                  [class.rejected]="item.status === 'REJECTED'"
                >
                  {{ reservationResult(item) }}
                </p>
              </article>
            }
          </div>
        } @else {
          <div class="soft-empty">
            <app-icon name="reservation" />
            <div>
              <strong>Aucune demande récente</strong>
              <p>Votre première demande apparaîtra ici.</p>
            </div>
            <a class="btn btn-secondary" routerLink="/member/reservations/new">Créer une demande</a>
          </div>
        }
      </section>
    }`,
  styles: [
    `
      .primary-cta app-icon {
        width: 18px;
      }
      .action-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 1rem;
        margin-bottom: 2.2rem;
      }
      .action-card {
        position: relative;
        overflow: hidden;
        min-height: 160px;
        display: grid;
        grid-template-columns: 1fr auto;
        grid-template-rows: auto 1fr;
        gap: 0.75rem;
        padding: 1.3rem;
        background: var(--aiac-surface);
        border: 1px solid var(--aiac-border);
        border-radius: var(--radius);
        box-shadow: var(--shadow-sm);
        text-decoration: none;
        transition:
          transform var(--duration) var(--ease-out),
          box-shadow var(--duration) var(--ease-out),
          border-color var(--duration) ease;
      }
      .action-card::after {
        content: '';
        position: absolute;
        inset: auto -30% -60% auto;
        width: 160px;
        height: 160px;
        border-radius: 50%;
        background: radial-gradient(
          circle,
          color-mix(in srgb, var(--aiac-sky) 20%, transparent),
          transparent 70%
        );
        transition: transform 0.6s var(--ease-out);
        pointer-events: none;
      }
      .action-card:hover {
        transform: translateY(-4px);
        border-color: var(--aiac-border-strong);
        box-shadow: var(--shadow);
      }
      .action-card:hover::after {
        transform: scale(1.5);
      }
      .action-icon {
        display: grid;
        place-items: center;
        width: 46px;
        height: 46px;
        border-radius: 14px;
        color: #fff;
        background: var(--brand-gradient);
        box-shadow: 0 8px 18px rgba(18, 63, 115, 0.25);
        transition: transform var(--duration) var(--ease-spring);
      }
      .action-card:hover .action-icon {
        transform: rotate(-6deg) scale(1.08);
      }
      .action-card div {
        grid-column: 1/-1;
      }
      .action-card h2 {
        font-size: 1rem;
        margin: 0 0 0.25rem;
      }
      .action-card p {
        color: var(--aiac-muted);
        font-size: 0.83rem;
        margin: 0;
      }
      .arrow {
        align-self: center;
        color: var(--aiac-sky);
        font-size: 1.2rem;
        transition: transform var(--duration) var(--ease-out);
      }
      .action-card:hover .arrow {
        transform: translateX(5px);
      }
      .member-section {
        margin-top: 2rem;
      }
      .section-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1rem;
      }
      .section-head h2 {
        font-size: 1.35rem;
        color: var(--aiac-heading);
        margin: 0.15rem 0;
      }
      .section-head p {
        color: var(--aiac-muted);
        font-size: 0.9rem;
        margin: 0;
      }
      .text-link {
        font-size: 0.86rem;
        white-space: nowrap;
      }
      .events-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1rem;
      }
      .request-cards {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1rem;
      }
      .request-card {
        padding: 1.2rem;
        background: var(--aiac-surface);
        border: 1px solid var(--aiac-border);
        border-radius: var(--radius);
        box-shadow: var(--shadow-sm);
        transition:
          transform var(--duration) var(--ease-out),
          box-shadow var(--duration) var(--ease-out);
      }
      .request-card:hover {
        transform: translateY(-3px);
        box-shadow: var(--shadow);
      }
      .request-top {
        display: flex;
        justify-content: space-between;
      }
      .request-icon {
        display: grid;
        place-items: center;
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: var(--aiac-light-blue);
        color: var(--aiac-accent);
      }
      .request-card h3 {
        font-size: 1rem;
        color: var(--aiac-heading);
        margin: 0.9rem 0;
      }
      .request-card dl {
        display: grid;
        gap: 0.4rem;
        margin: 0;
      }
      .request-card dl div {
        display: flex;
        justify-content: space-between;
        gap: 0.7rem;
      }
      .request-card dt {
        color: var(--aiac-muted);
        font-size: 0.78rem;
      }
      .request-card dd {
        margin: 0;
        text-align: right;
        font-size: 0.78rem;
        font-weight: 700;
      }
      .request-result {
        margin: 1rem 0 0;
        padding: 0.65rem;
        border-radius: 8px;
        background: var(--tone-warning-bg);
        color: var(--tone-warning-fg);
        font-size: 0.8rem;
        font-weight: 750;
      }
      .request-result.approved {
        background: var(--tone-success-bg);
        color: var(--tone-success-fg);
      }
      .request-result.rejected {
        background: var(--tone-danger-bg);
        color: var(--tone-danger-fg);
      }
      .soft-empty {
        animation: fade-in 0.5s ease both;
        min-height: 130px;
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1.2rem;
        border: 1px dashed var(--aiac-border);
        border-radius: var(--radius);
        background: rgba(255, 255, 255, 0.55);
        color: var(--aiac-muted);
      }
      .soft-empty > app-icon {
        width: 38px;
        height: 38px;
        color: var(--aiac-sky);
      }
      .soft-empty strong {
        color: var(--aiac-text);
      }
      .soft-empty p {
        margin: 0.15rem 0;
      }
      .soft-empty .btn {
        margin-left: auto;
      }
      @media (max-width: 1024px) {
        .action-grid {
          grid-template-columns: repeat(2, 1fr);
        }
        .events-grid {
          grid-template-columns: repeat(2, 1fr);
        }
        .request-cards {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 768px) {
        .section-head {
          align-items: flex-start;
          flex-direction: column;
        }
        .events-grid,
        .request-cards {
          grid-template-columns: 1fr;
        }
        .primary-cta {
          width: auto;
        }
        .soft-empty {
          align-items: flex-start;
          flex-wrap: wrap;
        }
        .soft-empty .btn {
          margin-left: 0;
        }
      }
      @media (max-width: 520px) {
        .action-grid {
          grid-template-columns: 1fr;
          margin-bottom: 1.4rem;
        }
        .action-card {
          min-height: 128px;
        }
        .primary-cta {
          width: 100%;
        }
      }
    `,
  ],
})
export class MemberDashboardComponent {
  readonly auth = inject(AuthService);
  private readonly eventsApi = inject(EventService);
  private readonly reservationsApi = inject(ReservationService);
  private readonly participationsApi = inject(ParticipationService);
  private readonly toast = inject(ToastService);
  readonly events = signal<Event[]>([]);
  readonly reservations = signal<Reservation[]>([]);
  readonly participations = signal<Participation[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busyId = signal<number | null>(null);
  readonly joinedIds = computed(() => new Set(this.participations().map((item) => item.eventId)));
  readonly available = computed(() => availableEvents(this.events(), this.auth.user()?.id));
  readonly nextAvailable = computed(() =>
    [...this.available()]
      .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
      .slice(0, 3),
  );
  readonly recentReservations = computed(() =>
    [...this.reservations()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3),
  );
  readonly organized = computed(() => organizedEvents(this.events(), this.auth.user()?.id));
  readonly actions: MemberAction[] = [
    {
      title: 'Événements disponibles',
      description: 'Découvrez les activités auxquelles participer.',
      link: '/member/events',
      icon: 'event',
    },
    {
      title: 'Mes réservations',
      description: 'Suivez vos demandes et les salles attribuées.',
      link: '/member/reservations',
      icon: 'reservation',
    },
    {
      title: 'Mes participations',
      description: 'Retrouvez les événements auxquels vous êtes inscrit.',
      link: '/member/participations',
      icon: 'participation',
    },
    {
      title: 'Mes événements organisés',
      description: 'Gérez les événements issus de vos demandes.',
      link: '/member/events/organized',
      icon: 'calendar',
    },
  ];

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      events: this.eventsApi.list({ page: 0, size: 3 }),
      reservations: this.reservationsApi.mine({ page: 0, size: 3 }),
      participations: this.participationsApi.mine({ page: 0, size: 100 }),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.events.set(data.events.content);
          this.reservations.set(data.reservations.content);
          this.participations.set(data.participations.content);
        },
        error: (error) => this.error.set(mapApiError(error).message),
      });
  }

  canJoin(event: Event): boolean {
    return canParticipate(event, this.auth.user()?.id, this.joinedIds(), this.busyId());
  }
  join(event: Event): void {
    if (!this.canJoin(event)) return;
    this.busyId.set(event.id);
    this.participationsApi
      .participate(event.id)
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (participation) => {
          this.participations.update((items) => [...items, participation]);
          this.toast.show('Participation enregistrée.');
        },
        error: (error) => this.toast.show(mapApiError(error).message, 'error'),
      });
  }
  reservationResult(item: Reservation): string {
    if (item.status === 'APPROVED')
      return item.roomNumber ? `Salle attribuée : ${item.roomNumber}` : 'Demande approuvée';
    if (item.status === 'REJECTED') return 'Refusée';
    if (item.status === 'CANCELLED') return 'Annulée';
    return 'En attente';
  }
}

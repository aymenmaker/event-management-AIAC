import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, finalize } from 'rxjs';
import {
  EventService,
  ParticipationService,
  ReservationService,
} from '../../core/services/domain.services';
import { AuthService } from '../../core/auth/auth.service';
import {
  Event,
  EventParticipantsResponse,
  Participation,
  Reservation,
} from '../../core/models/api.models';
import { mapApiError } from '../../core/api/api-error';
import { ToastService } from '../../core/services/toast.service';
import {
  PageHeaderComponent,
  ViewStateComponent,
  ConfirmDialogComponent,
} from '../../shared/components/ui.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { EventParticipantsDialogComponent } from '../../shared/components/event-participants-dialog.component';
import { EventCardComponent } from '../../shared/components/event-card.component';
import { ParticipantPreviewComponent } from '../../shared/components/participant-preview.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  availableEvents,
  canCancel,
  canParticipate,
  eventDisplayStatus,
  isOrganizer,
  organizedEvents,
} from './event-participation.policy';

function pageValue<T>(value: { content: T[]; totalElements: number; totalPages: number } | T[]) {
  return Array.isArray(value)
    ? { content: value, totalElements: value.length, totalPages: value.length ? 1 : 0 }
    : value;
}

@Component({
  selector: 'app-member-events',
  imports: [PageHeaderComponent, ViewStateComponent, EventCardComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Événements disponibles"
      subtitle="Découvrez les prochains rendez-vous confirmés de l’Académie."
    /><app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && available().length === 0"
      emptyTitle="Aucun événement disponible"
      emptyText="Les événements que vous organisez restent accessibles dans Mes événements organisés."
      (retry)="load()"
    />
    @if (!loading() && !error()) {
      <section class="event-grid">
        @for (event of available(); track event.id) {
          <app-event-card
            [event]="event"
            [canJoin]="canParticipate(event)"
            [joined]="joinedIds().has(event.id)"
            [busy]="busyId() === event.id"
            (participate)="join(event)"
          />
        }
      </section>
      <app-pagination
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        (pageChange)="changePage($event)"
        (sizeChange)="changeSize($event)"
      />
    }`,
  styles: [
    `
      .event-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 1rem;
      }
      @media (max-width: 1050px) {
        .event-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 650px) {
        .event-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class MemberEventsComponent {
  private readonly api = inject(EventService);
  private readonly participations = inject(ParticipationService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  readonly events = signal<Event[]>([]);
  readonly joinedIds = signal(new Set<number>());
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busyId = signal<number | null>(null);
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly available = computed(() => availableEvents(this.events(), this.auth.user()?.id));
  isOrganizer(event: Event): boolean {
    return isOrganizer(event, this.auth.user()?.id);
  }
  canParticipate(event: Event): boolean {
    return canParticipate(event, this.auth.user()?.id, this.joinedIds(), this.busyId());
  }
  constructor() {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    forkJoin({
      events: this.api.list({
        page: this.page(),
        size: this.size(),
        sort: 'reservationRequest.requestedDate,asc',
      }),
      mine: this.participations.mine({ page: 0, size: 200 }),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (d) => {
          const events = pageValue(d.events);
          const participations = pageValue(d.mine);
          this.events.set(events.content);
          this.totalElements.set(events.totalElements);
          this.totalPages.set(events.totalPages);
          this.joinedIds.set(new Set(participations.content.map((p) => p.eventId)));
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changePage(page: number): void {
    this.page.set(page);
    this.load();
  }
  changeSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.load();
  }
  join(event: Event): void {
    if (!this.canParticipate(event)) return;
    this.busyId.set(event.id);
    this.participations
      .participate(event.id)
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => {
          this.joinedIds.update((ids) => new Set(ids).add(event.id));
          this.toast.show('Participation enregistrée.');
        },
        error: (e) => this.toast.show(mapApiError(e).message, 'error'),
      });
  }
}

@Component({
  selector: 'app-member-participations',
  imports: [DatePipe, PageHeaderComponent, ViewStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Mes participations"
      subtitle="Retrouvez les événements auxquels vous êtes inscrit."
    /><app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && items().length === 0"
      emptyTitle="Aucune participation"
      emptyText="Inscrivez-vous depuis la page Événements."
      (retry)="load()"
    />
    @if (!loading() && !error() && items().length) {
      <section class="participation-grid">
        @for (item of items(); track item.id) {
          <article class="card participation-card">
            <span class="eyebrow">Inscription confirmée</span>
            <h2>{{ item.eventTitle }}</h2>
            <p class="muted">
              Inscrit le {{ item.createdAt | date: 'dd MMMM yyyy à HH:mm' : '' : 'fr-FR' }}
            </p>
          </article>
        }
      </section>
      <app-pagination
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        (pageChange)="changePage($event)"
        (sizeChange)="changeSize($event)"
      />
    }`,
  styles: [
    `
      .participation-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1rem;
      }
      .participation-card {
        box-shadow: 0 7px 24px rgba(11, 31, 58, 0.055);
      }
      .participation-card h2 {
        font-size: 1.05rem;
        color: var(--aiac-heading);
        margin: 0.55rem 0 0.3rem;
      }
      .participation-card p {
        margin: 0;
      }
      @media (max-width: 900px) {
        .participation-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 600px) {
        .participation-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class MemberParticipationsComponent {
  private readonly api = inject(ParticipationService);
  readonly items = signal<Participation[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  constructor() {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.api
      .mine({ page: this.page(), size: this.size(), sort: 'createdAt,desc' })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.items.set(result.content);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changePage(page: number): void {
    this.page.set(page);
    this.load();
  }
  changeSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.load();
  }
}

@Component({
  selector: 'app-member-reservations',
  imports: [
    DatePipe,
    RouterLink,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Mes réservations"
      subtitle="Suivez l’avancement de vos demandes."
      ><a class="btn btn-primary" routerLink="/member/reservations/new"
        >Nouvelle demande</a
      ></app-page-header
    ><app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && items().length === 0"
      emptyTitle="Aucune demande"
      emptyText="Votre première demande apparaîtra ici."
      (retry)="load()"
    />
    @if (!loading() && !error() && items().length) {
      <section class="reservation-grid">
        @for (item of items(); track item.id) {
          <article class="card reservation-card">
            <div class="reservation-head">
              <app-status-badge [status]="item.status" /><time
                [attr.datetime]="item.requestedDate"
                >{{ item.requestedDate | date: 'dd MMM yyyy' : '' : 'fr-FR' }}</time
              >
            </div>
            <h2>{{ item.eventTitle || 'Événement sans titre' }}</h2>
            <p class="description">{{ item.eventDescription }}</p>
            <dl>
              <div>
                <dt>Type de salle demandé</dt>
                <dd>{{ item.requestedRoomType }}</dd>
              </div>
              <div>
                <dt>Horaire</dt>
                <dd>{{ item.startTime.slice(0, 5) }} – {{ item.endTime.slice(0, 5) }}</dd>
              </div>
              <div>
                <dt>Salle</dt>
                <dd>
                  @if (item.roomNumber) {
                    <strong>{{ item.roomNumber }}</strong
                    ><small>{{ item.roomType }} · {{ item.roomLocation }}</small>
                  } @else {
                    <span>En attente d’attribution</span>
                  }
                </dd>
              </div>
            </dl>
            @if (item.rejectionReason) {
              <p class="rejection" role="status">{{ item.rejectionReason }}</p>
            }
          </article>
        }
      </section>
      <app-pagination
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        (pageChange)="changePage($event)"
        (sizeChange)="changeSize($event)"
      />
    }`,
  styles: [
    `
      .reservation-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 1rem;
      }
      .reservation-card {
        box-shadow: 0 7px 24px rgba(11, 31, 58, 0.055);
      }
      .reservation-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
      }
      .reservation-head time {
        color: var(--aiac-muted);
        font-size: 0.82rem;
      }
      .reservation-card h2 {
        font-size: 1.08rem;
        color: var(--aiac-heading);
        margin: 1rem 0 0.3rem;
      }
      .description {
        color: var(--aiac-muted);
        font-size: 0.86rem;
      }
      .reservation-card dl {
        display: grid;
        gap: 0.6rem;
        margin: 1rem 0 0;
        padding-top: 0.8rem;
        border-top: 1px solid var(--aiac-border);
      }
      .reservation-card dl div {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
      }
      .reservation-card dt {
        color: var(--aiac-muted);
        font-size: 0.8rem;
      }
      .reservation-card dd {
        display: grid;
        margin: 0;
        text-align: right;
        font-size: 0.82rem;
        font-weight: 650;
      }
      .reservation-card dd small {
        color: var(--aiac-muted);
        font-weight: 400;
      }
      .rejection {
        margin: 1rem 0 0;
        padding: 0.65rem;
        border-radius: 8px;
        background: var(--tone-danger-bg);
        color: var(--tone-danger-fg);
        font-size: 0.82rem;
      }
      @media (max-width: 760px) {
        .reservation-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class MemberReservationsComponent {
  private readonly api = inject(ReservationService);
  readonly items = signal<Reservation[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  constructor() {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.api
      .mine({ page: this.page(), size: this.size(), sort: 'createdAt,desc' })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.items.set(result.content);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changePage(page: number): void {
    this.page.set(page);
    this.load();
  }
  changeSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.load();
  }
}

@Component({
  selector: 'app-member-my-events',
  imports: [
    DatePipe,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    EventParticipantsDialogComponent,
    ParticipantPreviewComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Mes événements organisés"
      subtitle="Événements confirmés issus de vos réservations approuvées."
    /><app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && mine().length === 0"
      emptyTitle="Aucun événement organisé"
      (retry)="load()"
    />
    @if (!loading() && !error()) {
      <div class="grid grid-2">
        @for (event of mine(); track event.id) {
          <article class="card">
            <div class="toolbar">
              <app-status-badge [status]="eventDisplayStatus(event)" /><span class="muted">{{
                event.date | date: 'dd MMMM yyyy' : '' : 'fr-FR'
              }}</span>
            </div>
            <h2>{{ event.title }}</h2>
            <p class="muted">
              Salle {{ event.roomNumber }} · {{ event.startTime.slice(0, 5) }} –
              {{ event.endTime.slice(0, 5) }}
            </p>
            <app-participant-preview
              [participants]="event.participantPreview ?? null"
              [total]="event.participantCount ?? 0"
              (activated)="participantsEvent.set(event)"
            />
            <div class="actions">
              <button class="btn btn-secondary" (click)="participantsEvent.set(event)">
                {{ participantsButtonLabel(event.participantCount) }}
              </button>
              @if (canCancel(event)) {
                <button class="btn btn-danger" (click)="selected.set(event)">
                  Annuler l’événement
                </button>
              } @else if (event.temporalStatus === 'COMPLETED') {
                <span class="muted">Événement terminé</span>
              } @else if (event.temporalStatus === 'ONGOING') {
                <span class="muted">Événement en cours</span>
              }
            </div>
          </article>
        }
      </div>
      <app-pagination
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        (pageChange)="changePage($event)"
        (sizeChange)="changeSize($event)"
      />
    }
    <app-event-participants-dialog
      [event]="participantsEvent()"
      (closed)="participantsEvent.set(null)"
      (loaded)="participantsLoaded($event)"
    /><app-confirm-dialog
      [open]="!!selected()"
      title="Annuler cet événement ?"
      message="Cette action annulera aussi la réservation associée. Pour l’organisateur, elle doit être effectuée au moins 24 heures avant."
      confirmLabel="Annuler l’événement"
      [danger]="true"
      [busy]="busy()"
      (cancel)="selected.set(null)"
      (confirm)="cancel()"
    />`,
  styles: [],
})
export class MemberMyEventsComponent {
  private readonly api = inject(EventService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  readonly events = signal<Event[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly selected = signal<Event | null>(null);
  readonly participantsEvent = signal<Event | null>(null);
  readonly busy = signal(false);
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly mine = computed(() => organizedEvents(this.events(), this.auth.user()?.id));
  readonly canCancel = canCancel;
  readonly eventDisplayStatus = eventDisplayStatus;
  constructor() {
    this.load();
  }
  participantsButtonLabel(count?: number): string {
    return count == null
      ? 'Voir les inscrits'
      : `Voir les ${count} ${count === 1 ? 'inscrit' : 'inscrits'}`;
  }
  participantsLoaded(response: EventParticipantsResponse): void {
    this.events.update((events) =>
      events.map((event) =>
        event.id === response.eventId
          ? {
              ...event,
              participantCount: response.participantCount,
              participantPreview: response.participants.slice(0, 3).map((participant) => ({
                memberId: participant.memberId,
                fullName: participant.fullName,
              })),
            }
          : event,
      ),
    );
  }
  load(): void {
    this.loading.set(true);
    this.api
      .history({
        page: this.page(),
        size: this.size(),
        mine: true,
        sort: 'reservationRequest.requestedDate,desc',
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.events.set(result.content);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changePage(page: number): void {
    this.page.set(page);
    this.load();
  }
  changeSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.load();
  }
  cancel(): void {
    const e = this.selected();
    if (!e || this.busy()) return;
    this.busy.set(true);
    this.api
      .cancel(e.id)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.events.update((items) => items.filter((i) => i.id !== e.id));
          this.selected.set(null);
          this.toast.show('Événement annulé.');
        },
        error: (err) => this.toast.show(mapApiError(err).message, 'error'),
      });
  }
}

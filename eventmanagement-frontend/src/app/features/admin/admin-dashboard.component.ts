import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { mapApiError } from '../../core/api/api-error';
import {
  DashboardSummary,
  Event,
  Reservation,
  Room,
  RoomCalendarItem,
  RoomTypeOption,
  RoomUsage,
  requesterTypeLabel,
} from '../../core/models/api.models';
import {
  DashboardService,
  EventService,
  ReservationService,
  RoomService,
} from '../../core/services/domain.services';
import { StatCardComponent } from '../../shared/components/dashboard-ui.component';
import { IconComponent } from '../../shared/components/icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PageHeaderComponent, ViewStateComponent } from '../../shared/components/ui.component';

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}
function addDays(value: string, days: number): string {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}
function mondayOf(value: string): string {
  const date = parseDate(value);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return dateKey(date);
}

@Component({
  selector: 'app-admin-dashboard',
  imports: [
    DatePipe,
    RouterLink,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    StatCardComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <app-page-header
      title="Tableau de bord"
      subtitle="Occupation, activité et indicateurs opérationnels d’AIAC Events."
      eyebrow="Supervision"
    >
      <button class="btn btn-secondary" (click)="load()" [disabled]="loading()">
        <app-icon name="refresh" />Actualiser
      </button>
    </app-page-header>
    <app-view-state [loading]="loading()" [error]="error()" (retry)="load()" />
    @if (!loading() && !error()) {
      <section class="kpi-grid" aria-label="Indicateurs clés">
        <app-stat-card
          icon="reservation"
          [value]="summary().pendingReservations"
          label="Demandes en attente"
          context="À traiter"
        />
        <app-stat-card
          icon="event"
          [value]="summary().upcomingEvents"
          label="Événements à venir"
          context="Confirmés"
        />
        <app-stat-card
          icon="room"
          [value]="summary().activeRooms"
          label="Salles actives"
          context="Disponibles"
        />
        <app-stat-card
          icon="participation"
          [value]="summary().participations"
          label="Participations"
          context="Inscriptions enregistrées"
        />
        <app-stat-card
          icon="users"
          [value]="summary().activeUsers"
          label="Utilisateurs actifs"
          context="Comptes disponibles"
        />
      </section>

      <div class="dashboard-grid">
        <section class="panel calendar-panel">
          <div class="section-head">
            <div>
              <span class="section-kicker">Planification</span>
              <h2>Calendrier des salles</h2>
              <p>Événements confirmés, y compris les périodes passées consultées.</p>
            </div>
            <div class="view-switch">
              <button [class.active]="calendarView() === 'DAY'" (click)="changeCalendarView('DAY')">
                Jour</button
              ><button
                [class.active]="calendarView() === 'WEEK'"
                (click)="changeCalendarView('WEEK')"
              >
                Semaine
              </button>
            </div>
          </div>
          <div class="calendar-toolbar">
            <button class="btn btn-secondary compact" (click)="today()">Aujourd’hui</button>
            <button class="arrow" (click)="movePeriod(-1)" aria-label="Période précédente">
              ‹
            </button>
            <label class="date-picker"
              ><span class="sr-only">Date du calendrier</span
              ><input
                type="date"
                [value]="selectedDate()"
                (change)="selectDate($any($event.target).value)"
            /></label>
            <strong>{{ periodLabel() }}</strong>
            <button class="arrow" (click)="movePeriod(1)" aria-label="Période suivante">›</button>
            <select
              [value]="roomTypeFilter()"
              (change)="changeCalendarType($any($event.target).value)"
              aria-label="Type de salle"
            >
              <option value="">Tous les types</option>
              @for (type of roomTypes(); track type.value) {
                <option [value]="type.value">{{ type.label }}</option>
              }
            </select>
            <select
              [value]="roomFilter() ?? ''"
              (change)="changeCalendarRoom($any($event.target).value)"
              aria-label="Salle précise"
            >
              <option value="">Toutes les salles</option>
              @for (room of calendarRoomOptions(); track room.id) {
                <option [value]="room.id">{{ room.number }}</option>
              }
            </select>
          </div>

          @if (calendarLoading()) {
            <div class="calendar-state">
              <span class="loading-spinner"></span>Chargement du calendrier…
            </div>
          } @else if (calendarView() === 'DAY') {
            <div class="day-calendar">
              <div class="day-grid" [style.--room-count]="displayRooms().length">
                <div class="corner">Heure</div>
                @for (room of displayRooms(); track room.id) {
                  <div class="room-heading">
                    <strong>{{ room.number }}</strong
                    ><span>{{ room.type }}</span>
                  </div>
                }
                @for (hour of hours; track hour) {
                  <time>{{ hour }}:00</time>
                  @for (room of displayRooms(); track room.id) {
                    <div class="slot">
                      @for (item of eventsAt(room.id, hour); track item.eventId) {
                        <button class="event-block" (click)="selectedEvent.set(item)">
                          <strong>{{ item.title }}</strong
                          ><span>{{ shortTime(item.startTime) }}–{{ shortTime(item.endTime) }}</span
                          ><small>{{ item.organizerName }}</small>
                        </button>
                      }
                    </div>
                  }
                }
              </div>
              @if (!displayRooms().length) {
                <p class="empty-inline">Aucune salle ne correspond aux filtres.</p>
              }
            </div>
          } @else {
            <div class="week-grid">
              @for (day of weekDays(); track day) {
                <article>
                  <header>
                    <strong>{{ parse(day) | date: 'EEE dd' : '' : 'fr-FR' }}</strong>
                  </header>
                  @for (item of eventsForDay(day); track item.eventId) {
                    <button class="week-event" (click)="selectedEvent.set(item)">
                      <time>{{ shortTime(item.startTime) }}</time
                      ><span
                        ><strong>{{ item.title }}</strong
                        ><small>{{ item.roomNumber }} · {{ item.organizerName }}</small></span
                      >
                    </button>
                  } @empty {
                    <p>Libre</p>
                  }
                </article>
              }
            </div>
          }
        </section>

        <section class="panel usage-panel">
          <div class="section-head">
            <div>
              <span class="section-kicker">Analyse</span>
              <h2>Utilisation des salles</h2>
              <p>Événements confirmés et réalisés.</p>
            </div>
            <select
              [value]="usagePeriod()"
              (change)="changeUsagePeriod($any($event.target).value)"
              aria-label="Période des statistiques"
            >
              <option value="7D">7 derniers jours</option>
              <option value="30D">30 derniers jours</option>
              <option value="3M">3 derniers mois</option>
              <option value="YEAR">Année en cours</option>
            </select>
          </div>
          @if (usageLoading()) {
            <div class="calendar-state">
              <span class="loading-spinner"></span>Calcul des statistiques…
            </div>
          } @else if (usage().length) {
            <div class="usage-chart">
              @for (item of usage().slice(0, 10); track item.roomId) {
                <div class="usage-row">
                  <div>
                    <strong>{{ item.roomNumber }}</strong
                    ><small>{{ item.roomType }}</small>
                  </div>
                  <span class="bar-track"
                    ><span class="bar" [style.width.%]="usageWidth(item.usageCount)"></span></span
                  ><b>{{ item.usageCount }}</b>
                </div>
              }
            </div>
          } @else {
            <p class="empty-inline">Aucune utilisation sur cette période.</p>
          }
        </section>

        <section class="panel requests-panel">
          <div class="section-head">
            <div>
              <span class="section-kicker">Prioritaire</span>
              <h2>Demandes récentes</h2>
            </div>
            <a routerLink="/admin/reservations" class="text-link">Voir toutes →</a>
          </div>
          @if (requests().length) {
            <div class="compact-list">
              @for (item of requests(); track item.id) {
                <a routerLink="/admin/reservations" [queryParams]="{ reservation: item.id }"
                  ><span
                    ><strong>{{ item.eventTitle || 'Événement sans titre' }}</strong
                    ><small
                      >{{ item.organizerFullName }} ·
                      {{ requesterLabel(item.organizerRequesterType) }}</small
                    ></span
                  ><time>{{ item.requestedDate | date: 'dd/MM/yyyy' }}</time
                  ><app-status-badge [status]="item.status"
                /></a>
              }
            </div>
          } @else {
            <p class="empty-inline">Aucune demande en attente.</p>
          }
        </section>

        <section class="panel events-panel">
          <div class="section-head">
            <div>
              <span class="section-kicker">Agenda</span>
              <h2>Prochains événements</h2>
            </div>
            <a routerLink="/admin/events" class="text-link">Voir tous →</a>
          </div>
          @if (events().length) {
            <div class="compact-list">
              @for (item of events(); track item.id) {
                <a routerLink="/admin/events"
                  ><span
                    ><strong>{{ item.title }}</strong
                    ><small
                      >{{ item.organizerFullName }} ·
                      {{ requesterLabel(item.organizerRequesterType) }} · Salle
                      {{ item.roomNumber }}</small
                    ></span
                  ><time>{{ item.date | date: 'dd/MM' }}<br />{{ shortTime(item.startTime) }}</time
                  ><app-status-badge [status]="item.temporalStatus"
                /></a>
              }
            </div>
          } @else {
            <p class="empty-inline">Aucun événement à venir.</p>
          }
        </section>
      </div>
    }

    @if (selectedEvent()) {
      <div class="detail-backdrop" (click)="selectedEvent.set(null)">
        <aside
          class="event-detail"
          role="dialog"
          aria-modal="true"
          aria-labelledby="calendar-event-title"
          (click)="$event.stopPropagation()"
        >
          <header>
            <div>
              <span class="section-kicker">Occupation de salle</span>
              <h2 id="calendar-event-title">{{ selectedEvent()!.title }}</h2>
            </div>
            <button (click)="selectedEvent.set(null)" aria-label="Fermer">×</button>
          </header>
          <dl>
            <div>
              <dt>Demandeur</dt>
              <dd>{{ selectedEvent()!.organizerName }}</dd>
            </div>
            <div>
              <dt>Fonction</dt>
              <dd>{{ requesterLabel(selectedEvent()!.organizerRequesterType) }}</dd>
            </div>
            <div>
              <dt>Salle</dt>
              <dd>{{ selectedEvent()!.roomNumber }} · {{ selectedEvent()!.roomLocation }}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{{ selectedEvent()!.roomType }}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{{ selectedEvent()!.date | date: 'dd MMMM yyyy' : '' : 'fr-FR' }}</dd>
            </div>
            <div>
              <dt>Horaires</dt>
              <dd>
                {{ shortTime(selectedEvent()!.startTime) }}–{{
                  shortTime(selectedEvent()!.endTime)
                }}
              </dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd>Confirmé</dd>
            </div>
            <div>
              <dt>Inscrits</dt>
              <dd>{{ selectedEvent()!.participantCount }}</dd>
            </div>
          </dl>
        </aside>
      </div>
    }`,
  styles: [
    `
      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 0.85rem;
        margin-bottom: 1rem;
      }
      .dashboard-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.65fr) minmax(330px, 0.75fr);
        gap: 1rem;
      }
      .panel {
        min-width: 0;
        padding: 1.15rem;
        background: var(--aiac-surface);
        border: 1px solid var(--aiac-border);
        border-radius: var(--radius);
        box-shadow: var(--shadow-sm);
        transition:
          box-shadow var(--duration) var(--ease-out),
          border-color var(--duration) ease;
      }
      .panel:hover {
        border-color: var(--aiac-border-strong);
        box-shadow: var(--shadow);
      }
      .calendar-panel {
        grid-column: 1/2;
      }
      .usage-panel {
        grid-column: 2/3;
      }
      .section-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1rem;
      }
      .section-head h2 {
        font-size: 1.08rem;
        color: var(--aiac-heading);
        margin: 0.12rem 0;
      }
      .section-head p {
        font-size: 0.8rem;
        color: var(--aiac-muted);
        margin: 0;
      }
      .section-kicker {
        font-size: 0.65rem;
        font-weight: 850;
        color: var(--aiac-red);
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }
      .view-switch {
        display: flex;
        padding: 0.2rem;
        border-radius: 9px;
        background: var(--aiac-background);
      }
      .view-switch button {
        transition:
          background-color var(--duration) ease,
          color var(--duration) ease;
        border: 0;
        border-radius: 7px;
        background: transparent;
        padding: 0.4rem 0.65rem;
        color: var(--aiac-muted);
        font-weight: 700;
      }
      .view-switch button.active {
        background: var(--aiac-surface);
        color: var(--aiac-accent);
        box-shadow: var(--shadow-sm);
      }
      .calendar-toolbar {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        flex-wrap: wrap;
        margin-bottom: 0.8rem;
      }
      .calendar-toolbar .compact {
        min-height: 38px;
        padding: 0.4rem 0.65rem;
      }
      .calendar-toolbar .arrow {
        width: 36px;
        height: 36px;
        border: 1px solid var(--aiac-border);
        border-radius: 8px;
        background: var(--aiac-surface);
        color: var(--aiac-accent);
        font-size: 1.2rem;
      }
      .calendar-toolbar input,
      .calendar-toolbar select,
      .usage-panel select {
        height: 38px;
        border: 1px solid var(--aiac-border);
        border-radius: 8px;
        background: var(--aiac-surface);
        padding: 0 0.55rem;
      }
      .calendar-toolbar > strong {
        margin-right: auto;
        font-size: 0.84rem;
        color: var(--aiac-heading);
      }
      .day-calendar {
        overflow: auto;
      }
      .day-grid {
        display: grid;
        grid-template-columns: 64px repeat(var(--room-count), minmax(145px, 1fr));
        min-width: max(100%, calc(64px + var(--room-count) * 145px));
        border: 1px solid var(--aiac-border);
        border-radius: 10px;
        overflow: hidden;
      }
      .corner,
      .room-heading,
      .day-grid > time,
      .slot {
        padding: 0.55rem;
        border-right: 1px solid var(--aiac-border);
        border-bottom: 1px solid var(--aiac-border);
      }
      .corner,
      .room-heading {
        position: sticky;
        top: 0;
        background: var(--aiac-surface-2);
        z-index: 2;
      }
      .corner,
      .day-grid > time {
        color: var(--aiac-muted);
        font-size: 0.72rem;
      }
      .room-heading {
        display: grid;
      }
      .room-heading span {
        font-size: 0.67rem;
        color: var(--aiac-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .slot {
        min-height: 62px;
        padding: 0.25rem;
      }
      .event-block {
        width: 100%;
        display: grid;
        gap: 0.05rem;
        padding: 0.35rem;
        border: 0;
        border-left: 3px solid var(--aiac-red);
        border-radius: 6px;
        background: var(--aiac-light-blue);
        color: var(--aiac-accent);
        text-align: left;
      }
      .event-block,
      .week-event {
        transition:
          transform var(--duration-fast) var(--ease-out),
          box-shadow var(--duration) ease;
      }
      .event-block:hover,
      .week-event:hover {
        transform: translateY(-1px);
        box-shadow: var(--shadow-sm);
      }
      .event-block strong {
        font-size: 0.72rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .event-block span,
      .event-block small {
        font-size: 0.64rem;
      }
      .week-grid {
        display: grid;
        grid-template-columns: repeat(7, minmax(135px, 1fr));
        overflow: auto;
        border: 1px solid var(--aiac-border);
        border-radius: 10px;
      }
      .week-grid article {
        min-height: 285px;
        border-right: 1px solid var(--aiac-border);
        padding: 0.45rem;
      }
      .week-grid article:last-child {
        border: 0;
      }
      .week-grid header {
        padding: 0.35rem;
        border-bottom: 1px solid var(--aiac-border);
        text-transform: capitalize;
      }
      .week-grid article > p {
        color: var(--aiac-muted);
        font-size: 0.75rem;
        text-align: center;
      }
      .week-event {
        width: 100%;
        display: flex;
        gap: 0.35rem;
        margin-top: 0.45rem;
        padding: 0.4rem;
        border: 0;
        border-radius: 7px;
        background: var(--aiac-light-blue);
        color: var(--aiac-accent);
        text-align: left;
      }
      .week-event time {
        font-size: 0.65rem;
        font-weight: 800;
      }
      .week-event span {
        display: grid;
        min-width: 0;
      }
      .week-event strong,
      .week-event small {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .week-event strong {
        font-size: 0.7rem;
      }
      .week-event small {
        font-size: 0.62rem;
      }
      .calendar-state {
        min-height: 160px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.6rem;
        color: var(--aiac-muted);
      }
      .usage-chart {
        display: grid;
        gap: 0.8rem;
      }
      .usage-row {
        display: grid;
        grid-template-columns: 110px 1fr 28px;
        align-items: center;
        gap: 0.65rem;
      }
      .usage-row > div {
        display: grid;
      }
      .usage-row strong {
        font-size: 0.82rem;
      }
      .usage-row small {
        color: var(--aiac-muted);
        font-size: 0.65rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .bar-track {
        height: 10px;
        border-radius: 10px;
        background: var(--aiac-background);
        overflow: hidden;
      }
      .bar {
        display: block;
        height: 100%;
        min-width: 4px;
        border-radius: 10px;
        background: var(--sky-gradient);
        transform-origin: left;
        animation: grow-x 1s var(--ease-out) both;
      }
      .usage-row b {
        color: var(--aiac-heading);
        font-size: 0.85rem;
      }
      .compact-list {
        display: grid;
      }
      .compact-list > a {
        display: grid;
        grid-template-columns: 1fr auto auto;
        align-items: center;
        gap: 0.7rem;
        padding: 0.7rem 0;
        border-bottom: 1px solid var(--aiac-border);
        text-decoration: none;
      }
      .compact-list > a {
        border-radius: 10px;
        transition:
          background-color var(--duration-fast) ease,
          padding var(--duration) var(--ease-out);
      }
      .compact-list > a:hover {
        background: var(--aiac-surface-2);
        padding-inline: 0.6rem;
      }
      .compact-list > a:last-child {
        border: 0;
      }
      .compact-list span {
        display: grid;
      }
      .compact-list strong {
        font-size: 0.82rem;
      }
      .compact-list small,
      .compact-list time {
        color: var(--aiac-muted);
        font-size: 0.72rem;
      }
      .text-link {
        color: var(--aiac-accent);
        font-size: 0.8rem;
        font-weight: 750;
        text-decoration: none;
      }
      .empty-inline {
        padding: 2rem;
        text-align: center;
        color: var(--aiac-muted);
      }
      .detail-backdrop {
        position: fixed;
        inset: 0;
        z-index: 900;
        background: rgba(5, 18, 34, 0.55);
        display: flex;
        justify-content: flex-end;
      }
      .event-detail {
        width: min(440px, 100%);
        height: 100%;
        overflow: auto;
        background: var(--aiac-surface);
        padding: 1.4rem;
        box-shadow: -20px 0 60px rgba(0, 0, 0, 0.2);
      }
      .event-detail header {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        border-bottom: 1px solid var(--aiac-border);
      }
      .event-detail h2 {
        margin: 0.2rem 0 1rem;
      }
      .event-detail header button {
        border: 0;
        background: transparent;
        color: var(--aiac-muted);
        font-size: 1.6rem;
        transition: transform var(--duration) var(--ease-out);
      }
      .event-detail header button:hover {
        transform: rotate(90deg);
        color: var(--aiac-heading);
      }
      .event-detail dl {
        display: grid;
        margin-top: 1rem;
      }
      .event-detail dl > div {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.75rem 0;
        border-bottom: 1px solid var(--aiac-border);
      }
      .event-detail dt {
        color: var(--aiac-muted);
      }
      .event-detail dd {
        margin: 0;
        text-align: right;
        font-weight: 700;
      }
      @media (min-width: 1251px) {
        .kpi-grid {
          grid-template-columns: repeat(5, minmax(0, 1fr));
        }
      }
      @media (max-width: 1250px) {
        .dashboard-grid {
          grid-template-columns: 1fr;
        }
        .calendar-panel,
        .usage-panel {
          grid-column: auto;
        }
        .kpi-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 650px) {
        .kpi-grid {
          grid-template-columns: 1fr;
        }
        .section-head {
          align-items: flex-start;
          flex-direction: column;
        }
        .calendar-toolbar > strong {
          width: 100%;
          order: -1;
        }
        .compact-list > a {
          grid-template-columns: 1fr auto;
        }
        .compact-list app-status-badge {
          display: none;
        }
      }
    `,
  ],
})
export class AdminDashboardComponent {
  private readonly dashboardApi = inject(DashboardService);
  private readonly roomsApi = inject(RoomService);
  private readonly reservationsApi = inject(ReservationService);
  private readonly eventsApi = inject(EventService);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly summary = signal<DashboardSummary>({
    pendingReservations: 0,
    upcomingEvents: 0,
    activeRooms: 0,
    participations: 0,
    activeUsers: 0,
  });
  readonly rooms = signal<Room[]>([]);
  readonly roomTypes = signal<RoomTypeOption[]>([]);
  readonly requests = signal<Reservation[]>([]);
  readonly events = signal<Event[]>([]);
  readonly calendar = signal<RoomCalendarItem[]>([]);
  readonly usage = signal<RoomUsage[]>([]);
  readonly calendarLoading = signal(false);
  readonly usageLoading = signal(false);
  readonly selectedDate = signal(dateKey(new Date()));
  readonly calendarView = signal<'DAY' | 'WEEK'>('WEEK');
  readonly roomTypeFilter = signal('');
  readonly roomFilter = signal<number | null>(null);
  readonly usagePeriod = signal('30D');
  readonly selectedEvent = signal<RoomCalendarItem | null>(null);
  readonly hours = Array.from({ length: 11 }, (_, index) => index + 8);
  readonly requesterLabel = requesterTypeLabel;
  readonly weekStart = computed(() => mondayOf(this.selectedDate()));
  readonly weekDays = computed(() =>
    Array.from({ length: 7 }, (_, index) => addDays(this.weekStart(), index)),
  );
  readonly periodLabel = computed(() =>
    this.calendarView() === 'DAY'
      ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(
          parseDate(this.selectedDate()),
        )
      : `Semaine du ${this.formatShort(this.weekStart())} au ${this.formatShort(addDays(this.weekStart(), 6))}`,
  );
  readonly calendarRoomOptions = computed(() => {
    const selectedType = this.roomTypeFilter();
    if (!selectedType) return this.rooms();
    const label = this.roomTypes().find((type) => type.value === selectedType)?.label;
    return this.rooms().filter((room) => room.type === label);
  });
  readonly displayRooms = computed(() => {
    const selected = this.roomFilter();
    const rooms = this.calendarRoomOptions().filter((room) => !selected || room.id === selected);
    return rooms;
  });
  readonly maxUsage = computed(() => Math.max(1, ...this.usage().map((item) => item.usageCount)));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    const [from, to] = this.calendarRange();
    forkJoin({
      summary: this.dashboardApi.summary(),
      rooms: this.roomsApi.list({ page: 0, size: 200, active: true, sort: 'number,asc' }),
      types: this.roomsApi.typeCatalog(),
      requests: this.reservationsApi.list({
        page: 0,
        size: 5,
        status: 'PENDING',
        sort: 'createdAt,desc',
      }),
      events: this.eventsApi.list({
        page: 0,
        size: 5,
        sort: 'reservationRequest.requestedDate,asc',
      }),
      calendar: this.dashboardApi.calendar(from, to),
      usage: this.dashboardApi.roomUsage(this.usagePeriod()),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.summary.set(data.summary);
          this.rooms.set(data.rooms.content);
          this.roomTypes.set(data.types);
          this.requests.set(data.requests.content);
          this.events.set(data.events.content);
          this.calendar.set(data.calendar);
          this.usage.set(data.usage);
        },
        error: (error) => this.error.set(mapApiError(error).message),
      });
  }

  private calendarRange(): [string, string] {
    return this.calendarView() === 'DAY'
      ? [this.selectedDate(), this.selectedDate()]
      : [this.weekStart(), addDays(this.weekStart(), 6)];
  }
  loadCalendar(): void {
    const [from, to] = this.calendarRange();
    this.calendarLoading.set(true);
    this.dashboardApi
      .calendar(from, to, this.roomTypeFilter() || undefined, this.roomFilter() ?? undefined)
      .pipe(finalize(() => this.calendarLoading.set(false)))
      .subscribe({
        next: (items) => this.calendar.set(items),
        error: (error) => this.error.set(mapApiError(error).message),
      });
  }
  selectDate(value: string): void {
    if (value) {
      this.selectedDate.set(value);
      this.loadCalendar();
    }
  }
  today(): void {
    this.selectedDate.set(dateKey(new Date()));
    this.loadCalendar();
  }
  movePeriod(direction: number): void {
    this.selectedDate.set(
      addDays(this.selectedDate(), direction * (this.calendarView() === 'WEEK' ? 7 : 1)),
    );
    this.loadCalendar();
  }
  changeCalendarView(view: 'DAY' | 'WEEK'): void {
    this.calendarView.set(view);
    this.loadCalendar();
  }
  changeCalendarType(value: string): void {
    this.roomTypeFilter.set(value);
    this.roomFilter.set(null);
    this.loadCalendar();
  }
  changeCalendarRoom(value: string): void {
    this.roomFilter.set(value ? Number(value) : null);
    this.loadCalendar();
  }
  changeUsagePeriod(value: string): void {
    this.usagePeriod.set(value);
    this.usageLoading.set(true);
    this.dashboardApi
      .roomUsage(value)
      .pipe(finalize(() => this.usageLoading.set(false)))
      .subscribe({
        next: (usage) => this.usage.set(usage),
        error: (error) => this.error.set(mapApiError(error).message),
      });
  }
  eventsAt(roomId: number, hour: number): RoomCalendarItem[] {
    return this.calendar().filter(
      (item) =>
        item.date === this.selectedDate() &&
        item.roomId === roomId &&
        Number(item.startTime.slice(0, 2)) === hour,
    );
  }
  eventsForDay(day: string): RoomCalendarItem[] {
    return this.calendar().filter((item) => item.date === day);
  }
  usageWidth(count: number): number {
    return (count / this.maxUsage()) * 100;
  }
  shortTime(value: string): string {
    return value.slice(0, 5);
  }
  parse(value: string): Date {
    return parseDate(value);
  }
  private formatShort(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' }).format(
      parseDate(value),
    );
  }
}

import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { finalize } from 'rxjs';
import { mapApiError } from '../../core/api/api-error';
import {
  Event,
  EventParticipant,
  EventParticipantsResponse,
  requesterTypeLabel,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/domain.services';

@Component({
  selector: 'app-event-participants-dialog',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` @if (event()) {
    <div class="backdrop" (click)="closed.emit()">
      <section
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="participants-title"
        (click)="$event.stopPropagation()"
      >
        <header>
          <div>
            <span class="eyebrow">Inscriptions</span>
            <h2 id="participants-title">{{ event()?.title }}</h2>
            @if (data()) {
              <p>{{ participantLabel(data()!.participantCount) }}</p>
            }
          </div>
          <button class="close" (click)="closed.emit()" aria-label="Fermer">×</button>
        </header>
        @if (loading()) {
          <div class="skeletons" role="status" aria-label="Chargement des inscrits">
            <span></span><span></span><span></span>
          </div>
        } @else if (error()) {
          <div class="state error" role="alert">
            <b>Impossible de charger les inscrits</b>
            <p>{{ error() }}</p>
            <button class="btn btn-secondary" (click)="load()">Réessayer</button>
          </div>
        } @else if (data()?.participants?.length === 0) {
          <div class="state">
            <span class="empty-icon" aria-hidden="true">◇</span
            ><b>Aucun participant n’est encore inscrit à cet événement</b>
          </div>
        } @else {
          <div class="participants">
            @for (participant of data()?.participants; track participant.participationId) {
              <article class="participant">
                <span class="avatar" aria-hidden="true">{{ initials(participant) }}</span>
                <div class="participant-identity">
                  <div class="participant-name-line">
                    <strong>{{ participant.fullName }}</strong>
                    @if (participant.memberId === data()!.organizerId) {
                      <span class="organizer-badge">Organisateur</span>
                    }
                  </div>
                  <small>{{ requesterLabel(participant.requesterType) }}</small
                  ><a [href]="'mailto:' + participant.email">{{ participant.email }}</a>
                </div>
                <time [attr.datetime]="participant.registeredAt">{{
                  participant.registeredAt | date: 'dd/MM/yyyy HH:mm'
                }}</time>
              </article>
            }
          </div>
        }
      </section>
    </div>
  }`,
  styles: [
    `
      .participant-identity small {
        color: var(--aiac-muted);
        font-size: 0.78rem;
      }
      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 850;
        background: rgba(5, 18, 34, 0.62);
        display: grid;
        place-items: center;
        padding: 1rem;
      }
      .dialog {
        width: min(720px, 100%);
        max-height: calc(100vh - 2rem);
        overflow: auto;
        background: var(--aiac-surface);
        border-radius: 18px;
        padding: 1.4rem;
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.3);
      }
      header {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        border-bottom: 1px solid var(--aiac-border);
        padding-bottom: 1rem;
      }
      h2 {
        margin: 0.2rem 0;
      }
      header p {
        margin: 0;
        color: var(--aiac-muted);
      }
      .close {
        border: 0;
        background: transparent;
        color: var(--aiac-heading);
        font-size: 1.8rem;
        align-self: start;
      }
      .participants {
        display: grid;
      }
      .participant {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 0.85rem;
        padding: 1rem 0;
        border-bottom: 1px solid var(--aiac-border);
      }
      .participant:last-child {
        border: 0;
      }
      .participant-identity {
        display: grid;
      }
      .participant-name-line {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.4rem;
        min-width: 0;
      }
      .participant-name-line strong {
        overflow-wrap: anywhere;
      }
      .organizer-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.2rem 0.55rem;
        border: 1px solid rgba(199, 31, 55, 0.2);
        border-radius: 999px;
        background: rgba(199, 31, 55, 0.08);
        color: var(--aiac-red-text);
        font-size: 0.72rem;
        font-weight: 700;
        line-height: 1;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        white-space: nowrap;
      }
      .participant a {
        color: var(--aiac-accent);
        font-size: 0.9rem;
      }
      .participant time {
        color: var(--aiac-muted);
        font-size: 0.85rem;
      }
      .avatar {
        display: grid;
        place-items: center;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: var(--aiac-light-blue);
        color: var(--aiac-accent);
        font-weight: 800;
      }
      .state {
        min-height: 220px;
        display: grid;
        place-content: center;
        justify-items: center;
        text-align: center;
        color: var(--aiac-muted);
        gap: 0.5rem;
      }
      .state p {
        margin: 0;
      }
      .error {
        color: var(--tone-danger-fg);
      }
      .empty-icon {
        font-size: 2.5rem;
        color: var(--aiac-sky);
      }
      .skeletons {
        display: grid;
        gap: 0.8rem;
        padding: 1rem 0;
      }
      .skeletons span {
        height: 62px;
        border-radius: 10px;
        background: linear-gradient(
          90deg,
          var(--aiac-skeleton) 25%,
          var(--aiac-surface-2) 50%,
          var(--aiac-skeleton) 75%
        );
        background-size: 200% 100%;
        animation: pulse 1.2s infinite;
      }
      @keyframes pulse {
        to {
          background-position: -200% 0;
        }
      }
      @media (max-width: 560px) {
        .dialog {
          padding: 1rem;
        }
        .participant {
          grid-template-columns: auto 1fr;
        }
        .participant time {
          grid-column: 2;
        }
        .participant-name-line {
          align-items: flex-start;
        }
        .backdrop {
          padding: 0.5rem;
        }
      }
    `,
  ],
})
export class EventParticipantsDialogComponent {
  private readonly api = inject(EventService);
  readonly event = input<Event | null>(null);
  readonly closed = output<void>();
  readonly loaded = output<EventParticipantsResponse>();
  readonly loading = signal(false);
  readonly error = signal('');
  readonly data = signal<EventParticipantsResponse | null>(null);
  readonly requesterLabel = requesterTypeLabel;

  constructor() {
    effect(() => {
      const selected = this.event();
      this.data.set(null);
      this.error.set('');
      if (selected) untracked(() => this.load(selected.id));
    });
  }

  load(eventId = this.event()?.id): void {
    if (eventId == null || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.api
      .getParticipants(eventId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.data.set(response);
          this.loaded.emit(response);
        },
        error: (error) => this.error.set(mapApiError(error).message),
      });
  }

  initials(participant: EventParticipant): string {
    return participant.fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase();
  }

  participantLabel(count: number): string {
    return `${count} ${count === 1 ? 'inscrit' : 'inscrits'}`;
  }
}

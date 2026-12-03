import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Event } from '../../core/models/api.models';
import { IconComponent } from './icon.component';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  selector: 'app-event-card',
  imports: [DatePipe, StatusBadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="event-card">
      <div class="event-top">
        <time [attr.datetime]="event().date">
          <strong>{{ event().date | date: 'dd' }}</strong>
          <span>{{ event().date | date: 'MMM' : '' : 'fr-FR' }}</span>
        </time>
        <app-status-badge [status]="displayStatus()" />
      </div>
      <div class="event-body">
        <h3>{{ event().title }}</h3>
        <p class="description">{{ event().description }}</p>
        <dl>
          <div>
            <dt><app-icon name="clock" />Horaire</dt>
            <dd>{{ shortTime(event().startTime) }} – {{ shortTime(event().endTime) }}</dd>
          </div>
          <div>
            <dt><app-icon name="map-pin" />Salle</dt>
            <dd>{{ event().roomNumber }} · {{ event().roomLocation }}</dd>
          </div>
          <div>
            <dt><app-icon name="user" />Organisateur</dt>
            <dd>{{ event().organizerFullName }}</dd>
          </div>
        </dl>
      </div>
      @if (showAction()) {
        <button
          class="btn"
          [class.btn-primary]="canJoin()"
          [class.btn-secondary]="!canJoin()"
          [class.joined]="joined()"
          [disabled]="!canJoin()"
          (click)="participate.emit()"
        >
          @if (busy()) {
            <span class="loading-spinner"></span>
          }
          {{ joined() ? 'Déjà inscrit' : 'Participer' }}
        </button>
      }
    </article>
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    .event-card {
      position: relative;
      height: 100%;
      display: flex;
      flex-direction: column;
      padding: 1.25rem;
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: var(--radius);
      box-shadow: var(--shadow-sm);
      transition:
        transform var(--duration) var(--ease-out),
        box-shadow var(--duration) var(--ease-out),
        border-color var(--duration) ease;
    }
    .event-card::before {
      content: '';
      position: absolute;
      inset: -1px;
      z-index: -1;
      border-radius: inherit;
      background: linear-gradient(
        135deg,
        var(--aiac-sky),
        transparent 40%,
        transparent 60%,
        var(--aiac-red)
      );
      opacity: 0;
      transition: opacity var(--duration) ease;
    }
    .event-card:hover {
      transform: translateY(-4px);
      border-color: transparent;
      box-shadow: var(--shadow);
    }
    .event-card:hover::before {
      opacity: 0.7;
    }
    .event-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
    }
    time {
      display: grid;
      place-content: center;
      width: 56px;
      height: 60px;
      line-height: 1;
      text-align: center;
      text-transform: uppercase;
      color: #fff;
      background: linear-gradient(160deg, #1a5797, var(--aiac-navy));
      border-radius: 14px;
      box-shadow: 0 8px 18px rgba(11, 31, 58, 0.28);
      transition: transform var(--duration) var(--ease-spring);
    }
    .event-card:hover time {
      transform: rotate(-4deg) scale(1.05);
    }
    time strong {
      font-family: var(--font-display);
      font-size: 1.35rem;
    }
    time span {
      margin-top: 0.15rem;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      opacity: 0.85;
    }
    .event-body {
      display: flex;
      flex: 1;
      flex-direction: column;
    }
    h3 {
      margin: 1rem 0 0.35rem;
      font-size: 1.1rem;
      line-height: 1.3;
    }
    .description {
      display: -webkit-box;
      min-height: 2.9em;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      color: var(--aiac-muted);
      font-size: 0.87rem;
    }
    dl {
      display: grid;
      gap: 0.5rem;
      margin: auto 0 1rem;
      padding-top: 0.85rem;
      border-top: 1px dashed var(--aiac-border);
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 0.8rem;
    }
    dt {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      color: var(--aiac-muted);
      font-size: 0.78rem;
    }
    dt app-icon {
      width: 14px;
      height: 14px;
    }
    dd {
      margin: 0;
      text-align: right;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .event-card > .btn {
      width: 100%;
    }
    .btn.joined {
      color: var(--tone-success-fg);
      background: var(--tone-success-bg);
      border-color: transparent;
      opacity: 1;
    }
  `,
})
export class EventCardComponent {
  readonly event = input.required<Event>();
  readonly displayStatus = input('UPCOMING');
  readonly showAction = input(true);
  readonly canJoin = input(false);
  readonly joined = input(false);
  readonly busy = input(false);
  readonly participate = output<void>();

  shortTime(value: string): string {
    return value.slice(0, 5);
  }
}

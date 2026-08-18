import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Event } from '../../core/models/api.models';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  selector: 'app-event-card',
  imports: [DatePipe, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<article class="event-card">
    <div class="event-top"><time [attr.datetime]="event().date"><strong>{{ event().date | date:'dd' }}</strong><span>{{ event().date | date:'MMM':'':'fr-FR' }}</span></time><app-status-badge [status]="displayStatus()" /></div>
    <div class="event-body"><h3>{{ event().title }}</h3><p class="description">{{ event().description }}</p><dl>
      <div><dt>Horaire</dt><dd>{{ shortTime(event().startTime) }} – {{ shortTime(event().endTime) }}</dd></div>
      <div><dt>Salle</dt><dd>{{ event().roomNumber }} · {{ event().roomLocation }}</dd></div>
      <div><dt>Organisateur</dt><dd>{{ event().organizerFullName }}</dd></div>
    </dl></div>
    @if (showAction()) { <button class="btn" [class.btn-primary]="canJoin()" [class.btn-secondary]="!canJoin()" [disabled]="!canJoin()" (click)="participate.emit()">@if(busy()){<span class="loading-spinner"></span>}{{ joined() ? 'Déjà inscrit' : 'Participer' }}</button> }
  </article>`,
  styles: [`
    .event-card{height:100%;display:flex;flex-direction:column;padding:1.2rem;background:#fff;border:1px solid var(--aiac-border);border-radius:var(--radius);box-shadow:0 7px 24px rgba(11,31,58,.065);transition:.18s}.event-card:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(11,31,58,.1)}.event-top{display:flex;justify-content:space-between;align-items:start}.event-top time{width:52px;height:55px;display:grid;place-content:center;text-align:center;border-radius:11px;background:var(--aiac-navy);color:#fff;line-height:1;text-transform:uppercase}.event-top time strong{font-size:1.28rem}.event-top time span{font-size:.72rem}.event-body{display:flex;flex:1;flex-direction:column}.event-card h3{font-size:1.08rem;color:var(--aiac-navy);margin:1rem 0 .35rem}.description{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;min-height:2.9em;color:var(--aiac-muted);font-size:.87rem}.event-card dl{display:grid;gap:.42rem;margin:auto 0 .9rem;padding-top:.8rem;border-top:1px solid var(--aiac-border)}.event-card dl div{display:flex;justify-content:space-between;gap:.8rem}.event-card dt{color:var(--aiac-muted);font-size:.78rem}.event-card dd{margin:0;text-align:right;font-size:.78rem;font-weight:700}.event-card>.btn{width:100%}
  `],
})
export class EventCardComponent {
  readonly event = input.required<Event>();
  readonly displayStatus = input('UPCOMING');
  readonly showAction = input(true);
  readonly canJoin = input(false);
  readonly joined = input(false);
  readonly busy = input(false);
  readonly participate = output<void>();
  shortTime(value: string): string { return value.slice(0, 5); }
}

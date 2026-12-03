import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ParticipantPreview } from '../../core/models/api.models';

@Component({
  selector: 'app-participant-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() === 0) {
      <span class="empty">Aucun inscrit</span>
    } @else if (participants() === null) {
      <span class="count">{{ countLabel() }}</span>
    } @else {
      <button
        type="button"
        class="preview"
        (click)="activated.emit()"
        [attr.aria-label]="accessibleLabel()"
        [title]="accessibleLabel()"
      >
        <span class="avatars" aria-hidden="true">
          @for (participant of visible(); track participant.memberId) {
            <span class="avatar">{{ initials(participant.fullName) }}</span>
          }
          @if (remaining() > 0) {
            <span class="more">+{{ remaining() }}</span>
          }
        </span>
        <span class="names">{{ namesLabel() }}</span>
      </button>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 120px;
      }
      .empty,
      .count {
        color: var(--aiac-muted);
        font-size: 0.78rem;
      }
      .preview {
        display: grid;
        gap: 0.3rem;
        padding: 0;
        border: 0;
        background: transparent;
        text-align: left;
      }
      .avatars {
        display: flex;
        align-items: center;
      }
      .avatar,
      .more {
        display: grid;
        place-items: center;
        width: 27px;
        height: 27px;
        margin-left: -5px;
        border: 2px solid var(--aiac-surface);
        border-radius: 50%;
        background: var(--aiac-light-blue);
        color: var(--aiac-accent);
        font-size: 0.61rem;
        font-weight: 850;
      }
      .avatar:first-child {
        margin-left: 0;
      }
      .more {
        background: var(--tone-neutral-bg);
        color: var(--aiac-muted);
      }
      .names {
        max-width: 180px;
        overflow: hidden;
        color: var(--aiac-muted);
        font-size: 0.72rem;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .preview:hover .names {
        color: var(--aiac-accent);
      }
    `,
  ],
})
export class ParticipantPreviewComponent {
  readonly participants = input<ParticipantPreview[] | null>(null);
  readonly total = input(0);
  readonly maxVisible = input(3);
  readonly activated = output<void>();
  readonly visible = computed(() => (this.participants() ?? []).slice(0, this.maxVisible()));
  readonly remaining = computed(() => Math.max(0, this.total() - this.visible().length));
  readonly countLabel = computed(
    () => `${this.total()} ${this.total() === 1 ? 'inscrit' : 'inscrits'}`,
  );
  readonly namesLabel = computed(() => {
    const names = this.visible()
      .map((item) => item.fullName)
      .join(', ');
    return this.remaining() ? `${names} +${this.remaining()}` : names;
  });
  readonly accessibleLabel = computed(
    () =>
      `${this.countLabel()} : ${this.visible()
        .map((item) => item.fullName)
        .join(
          ', ',
        )}${this.remaining() ? ` et ${this.remaining()} autres` : ''}. Voir la liste complète.`,
  );

  initials(fullName: string): string {
    return fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase();
  }
}

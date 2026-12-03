import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

// ---------------------------------------------------------------------------
// Page header
// ---------------------------------------------------------------------------
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="head">
      <div class="copy">
        <span class="eyebrow">{{ eyebrow() }}</span>
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p>{{ subtitle() }}</p>
        }
      </div>
      <div class="head-actions"><ng-content /></div>
    </header>
  `,
  styles: `
    .head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem 1.5rem;
      margin-bottom: 1.6rem;
    }
    .copy {
      min-width: 0;
    }
    h1 {
      margin: 0.35rem 0 0.25rem;
      font-size: clamp(1.6rem, 3vw, 2.25rem);
      font-weight: 800;
      line-height: 1.12;
      background: linear-gradient(120deg, var(--aiac-heading) 30%, var(--aiac-accent));
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    p {
      max-width: 62ch;
      margin: 0;
      color: var(--aiac-muted);
    }
    .head-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }
    .head-actions:empty {
      display: none;
    }
    @media (max-width: 600px) {
      .head {
        flex-direction: column;
        align-items: stretch;
      }
    }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('AIAC');
}

// ---------------------------------------------------------------------------
// Loading / error / empty state
// ---------------------------------------------------------------------------
@Component({
  selector: 'app-view-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="loading" role="status" aria-live="polite">
        <span class="sr-only">Chargement des données…</span>
        <div class="skeleton-grid" aria-hidden="true">
          @for (item of placeholders; track item) {
            <div class="skeleton-card">
              <span class="skeleton avatar"></span>
              <span class="skeleton line wide"></span>
              <span class="skeleton line"></span>
              <span class="skeleton line short"></span>
            </div>
          }
        </div>
      </div>
    } @else if (error()) {
      <div class="state error" role="alert">
        <span class="state-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path
              d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
            />
          </svg>
        </span>
        <b>Une difficulté est survenue</b>
        <p>{{ error() }}</p>
        <button class="btn btn-secondary" (click)="retry.emit()">Réessayer</button>
      </div>
    } @else if (empty()) {
      <div class="state">
        <span class="state-icon empty-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
            <path d="m3 7.5 9 4.5 9-4.5M12 12v9" />
          </svg>
        </span>
        <b>{{ emptyTitle() }}</b>
        <p>{{ emptyText() }}</p>
        <ng-content />
      </div>
    }
  `,
  styles: `
    .skeleton-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 1rem;
    }
    .skeleton-card {
      display: grid;
      gap: 0.7rem;
      padding: 1.25rem;
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: var(--radius);
      animation: fade-in 0.3s ease both;
    }
    .avatar {
      width: 42px;
      height: 42px;
      border-radius: 12px;
    }
    .line {
      height: 12px;
      width: 70%;
    }
    .line.wide {
      width: 90%;
      height: 16px;
    }
    .line.short {
      width: 40%;
    }
    .state {
      min-height: 220px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2.5rem 1.5rem;
      text-align: center;
      color: var(--aiac-muted);
      background: var(--aiac-surface);
      border: 1px dashed var(--aiac-border-strong);
      border-radius: var(--radius);
      animation: scale-in 0.35s var(--ease-out) both;
    }
    .state b {
      color: var(--aiac-heading);
      font-size: 1.05rem;
    }
    .state p {
      max-width: 46ch;
      margin: 0.35rem 0 1.1rem;
    }
    .state-icon {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      margin-bottom: 1rem;
      border-radius: 20px;
      color: var(--aiac-accent);
      background: var(--aiac-light-blue);
      animation: float 4s ease-in-out infinite;
    }
    .state-icon svg {
      width: 30px;
      height: 30px;
    }
    .error .state-icon {
      color: var(--tone-danger-fg);
      background: var(--tone-danger-bg);
      animation: none;
    }
  `,
})
export class ViewStateComponent {
  readonly loading = input(false);
  readonly error = input('');
  readonly empty = input(false);
  readonly emptyTitle = input('Aucune donnée');
  readonly emptyText = input('Il n’y a encore rien à afficher.');
  readonly retry = output<void>();
  protected readonly placeholders = [1, 2, 3];
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------
@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" aria-live="polite">
      @for (toast of service.items(); track toast.id) {
        <button
          type="button"
          [class]="'toast ' + toast.type"
          [class.leaving]="toast.leaving"
          (click)="service.dismiss(toast.id)"
          [style.--toast-duration.ms]="toast.duration"
        >
          <span class="icon" aria-hidden="true">
            {{ toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : 'i' }}
          </span>
          <span class="message">{{ toast.message }}</span>
          <span class="progress" aria-hidden="true"></span>
        </button>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      top: 1rem;
      right: 1rem;
      z-index: 1000;
      display: grid;
      gap: 0.65rem;
      width: min(400px, calc(100vw - 2rem));
    }
    .toast {
      --tone: var(--aiac-sky);
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.9rem 1rem 1rem;
      overflow: hidden;
      text-align: left;
      color: var(--aiac-text);
      background: var(--aiac-surface-glass);
      border: 1px solid var(--aiac-border);
      border-radius: 14px;
      box-shadow: var(--shadow-lg);
      backdrop-filter: blur(14px) saturate(140%);
      animation: toast-in 0.42s var(--ease-spring) both;
    }
    .toast.leaving {
      animation: toast-out 0.22s ease-in forwards;
    }
    .toast.success {
      --tone: var(--aiac-success);
    }
    .toast.error {
      --tone: var(--aiac-danger);
    }
    .icon {
      display: grid;
      place-items: center;
      flex: 0 0 auto;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      color: #fff;
      background: var(--tone);
      font-weight: 900;
      font-size: 0.85rem;
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--tone) 18%, transparent);
    }
    .message {
      font-weight: 600;
      font-size: 0.9rem;
    }
    .progress {
      position: absolute;
      left: 0;
      bottom: 0;
      height: 3px;
      width: 100%;
      background: var(--tone);
      transform-origin: left;
      animation: drain var(--toast-duration, 4500ms) linear forwards;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateX(40px) scale(0.96);
      }
    }
    @keyframes toast-out {
      to {
        opacity: 0;
        transform: translateX(40px) scale(0.96);
      }
    }
    @keyframes drain {
      to {
        transform: scaleX(0);
      }
    }
  `,
})
export class ToastContainerComponent {
  readonly service = inject(ToastService);
}

// ---------------------------------------------------------------------------
// Confirmation dialog
// ---------------------------------------------------------------------------
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'open() && cancel.emit()' },
  template: `
    @if (open()) {
      <div class="backdrop" (click)="cancel.emit()">
        <section
          class="dialog"
          role="alertdialog"
          aria-modal="true"
          [attr.aria-label]="title()"
          (click)="$event.stopPropagation()"
        >
          <span class="warn" [class.danger]="danger()" aria-hidden="true">!</span>
          <h2>{{ title() }}</h2>
          <p>{{ message() }}</p>
          <div class="actions">
            <button class="btn btn-secondary" (click)="cancel.emit()">Annuler</button>
            <button
              class="btn"
              [class.btn-danger]="danger()"
              [class.btn-primary]="!danger()"
              [disabled]="busy()"
              (click)="confirm.emit()"
            >
              @if (busy()) {
                <span class="loading-spinner"></span>
              }
              {{ confirmLabel() }}
            </button>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 900;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgba(5, 18, 34, 0.55);
    }
    .dialog {
      width: min(440px, 100%);
      padding: 1.6rem;
      background: var(--aiac-surface);
      border-radius: var(--radius-lg);
    }
    .warn {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: 14px;
      color: var(--tone-info-fg);
      background: var(--tone-info-bg);
      font-weight: 900;
      font-size: 1.2rem;
      animation: pop 0.5s var(--ease-spring) both 0.1s;
    }
    .warn.danger {
      color: var(--tone-danger-fg);
      background: var(--tone-danger-bg);
    }
    h2 {
      margin: 1rem 0 0.35rem;
      font-size: 1.25rem;
    }
    p {
      color: var(--aiac-muted);
    }
    .actions {
      justify-content: flex-end;
      margin-top: 1.25rem;
    }
    @keyframes pop {
      from {
        transform: scale(0.4) rotate(-12deg);
        opacity: 0;
      }
    }
  `,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirmer l’action');
  readonly message = input('Voulez-vous continuer ?');
  readonly confirmLabel = input('Confirmer');
  readonly danger = input(false);
  readonly busy = input(false);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}

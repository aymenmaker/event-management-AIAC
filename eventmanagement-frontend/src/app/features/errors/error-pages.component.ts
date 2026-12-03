import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-error-page',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="error-page">
      <div class="orbit" aria-hidden="true">
        <span class="ring r1"></span>
        <span class="ring r2"></span>
        <span class="satellite"><app-icon name="plane" /></span>
      </div>
      <span class="code">{{ code() }}</span>
      <h1>{{ title() }}</h1>
      <p>{{ message() }}</p>
      <a class="btn btn-primary" [routerLink]="home()">
        <app-icon name="dashboard" />Retour à l’accueil
      </a>
    </main>
  `,
  styles: `
    .error-page {
      position: relative;
      display: grid;
      place-content: center;
      justify-items: center;
      min-height: 100vh;
      padding: 2rem;
      overflow: hidden;
      text-align: center;
      background: radial-gradient(
        circle at 50% 40%,
        var(--aiac-light-blue),
        var(--aiac-background) 60%
      );
    }
    .orbit {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 520px;
      height: 520px;
      transform: translate(-50%, -55%);
      pointer-events: none;
    }
    .ring {
      position: absolute;
      inset: 0;
      border: 1px dashed var(--aiac-border-strong);
      border-radius: 50%;
      opacity: 0.6;
    }
    .r2 {
      inset: 90px;
      opacity: 0.4;
    }
    .satellite {
      position: absolute;
      inset: 0;
      animation: spin 16s linear infinite;
    }
    .satellite app-icon {
      position: absolute;
      top: -12px;
      left: 50%;
      width: 24px;
      height: 24px;
      color: var(--aiac-sky);
      transform: translateX(-50%) rotate(90deg);
    }
    .code {
      position: relative;
      font-family: var(--font-display);
      font-size: clamp(5.5rem, 18vw, 10rem);
      font-weight: 800;
      line-height: 1;
      letter-spacing: -0.05em;
      background: linear-gradient(
        180deg,
        color-mix(in srgb, var(--aiac-accent) 45%, transparent),
        transparent
      );
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
      animation: rise-in 0.7s var(--ease-out) both;
    }
    h1 {
      position: relative;
      margin: -1rem 0 0.5rem;
      font-size: 2rem;
      animation: rise-in 0.7s var(--ease-out) both 0.1s;
    }
    p {
      position: relative;
      max-width: 500px;
      color: var(--aiac-muted);
      animation: rise-in 0.7s var(--ease-out) both 0.2s;
    }
    .btn {
      animation: rise-in 0.7s var(--ease-out) both 0.3s;
    }
  `,
})
export class ErrorPageComponent {
  private readonly auth = inject(AuthService);
  readonly code = input('404');
  readonly title = input('Page introuvable');
  readonly message = input('La page demandée n’existe pas ou a été déplacée.');

  home(): string {
    return this.auth.authenticated() ? this.auth.dashboardUrl() : '/login';
  }
}

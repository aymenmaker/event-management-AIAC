import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type BrandVariant = 'color' | 'white' | 'color-symbol' | 'white-symbol';

@Component({
  selector: 'app-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.symbol]': "variant().includes('symbol')" },
  template: `<img [src]="source()" [alt]="alternativeText" />`,
  styles: [
    `
      :host {
        display: block;
        width: min(100%, 220px);
        height: 64px;
      }
      :host.symbol {
        width: 48px;
        height: 48px;
      }
      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        object-position: left center;
      }
      :host.symbol img {
        object-position: center;
      }
    `,
  ],
})
export class BrandComponent {
  readonly variant = input<BrandVariant>('color');
  readonly source = computed(() => {
    const files: Record<BrandVariant, string> = {
      color: '/assets/branding/aiac-events-logo-horizontal.png',
      white: '/assets/branding/aiac-events-logo-white.png',
      'color-symbol': '/assets/branding/aiac-events-symbol-color.png',
      'white-symbol': '/assets/branding/aiac-events-symbol-white.png',
    };
    return files[this.variant()];
  });
  readonly alternativeText = 'AIAC Events';
}

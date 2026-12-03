import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalElements() > size()) {
      <nav class="pagination" aria-label="Pagination">
        <p>{{ rangeStart() }}–{{ rangeEnd() }} sur {{ totalElements() }} {{ itemLabel() }}</p>
        <div class="pages">
          <button type="button" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)">
            Précédent
          </button>
          @for (item of visiblePages(); track item) {
            <button
              type="button"
              [class.current]="item === page()"
              [attr.aria-current]="item === page() ? 'page' : null"
              (click)="pageChange.emit(item)"
            >
              {{ item + 1 }}
            </button>
          }
          <button
            type="button"
            [disabled]="page() + 1 >= totalPages()"
            (click)="pageChange.emit(page() + 1)"
          >
            Suivant
          </button>
        </div>
        <label>
          <span class="sr-only">Résultats par page</span>
          <select [value]="size()" (change)="sizeChange.emit(+$any($event.target).value)">
            @for (option of sizeOptions(); track option) {
              <option [value]="option">{{ option }} / page</option>
            }
          </select>
        </label>
      </nav>
    }
  `,
  styles: `
    .pagination {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 1rem;
      margin-top: 1rem;
      padding: 0.75rem 1rem;
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: 14px;
      box-shadow: var(--shadow-xs);
    }
    .pagination p {
      margin: 0;
      color: var(--aiac-muted);
      font-size: 0.82rem;
    }
    .pages {
      display: flex;
      align-items: center;
      gap: 0.3rem;
    }
    .pages button {
      min-width: 36px;
      height: 36px;
      padding: 0 0.7rem;
      color: var(--aiac-accent);
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: 10px;
      font-size: 0.8rem;
      font-weight: 700;
      transition:
        transform var(--duration-fast) var(--ease-out),
        background-color var(--duration) ease,
        border-color var(--duration) ease;
    }
    .pages button:hover:not(:disabled):not(.current) {
      transform: translateY(-1px);
      border-color: var(--aiac-border-strong);
      background: var(--aiac-light-blue);
    }
    .pages button.current {
      color: #fff;
      background: var(--brand-gradient);
      border-color: transparent;
      box-shadow: 0 6px 14px rgba(18, 63, 115, 0.3);
      animation: scale-in 0.25s var(--ease-spring);
    }
    .pagination label {
      justify-self: end;
    }
    .pagination select {
      height: 36px;
      padding: 0 0.55rem;
      color: var(--aiac-text);
      background: var(--aiac-surface);
      border: 1px solid var(--aiac-border);
      border-radius: 10px;
    }
    @media (max-width: 780px) {
      .pagination {
        grid-template-columns: 1fr;
      }
      .pagination p,
      .pagination label {
        justify-self: center;
      }
      .pages {
        justify-content: center;
        max-width: 100%;
        overflow-x: auto;
      }
    }
  `,
})
export class PaginationComponent {
  readonly page = input(0);
  readonly size = input(10);
  readonly totalElements = input(0);
  readonly totalPages = input(0);
  readonly sizeOptions = input([10, 20, 50]);
  readonly itemLabel = input('résultats');
  readonly pageChange = output<number>();
  readonly sizeChange = output<number>();
  readonly rangeStart = computed(() => (this.totalElements() ? this.page() * this.size() + 1 : 0));
  readonly rangeEnd = computed(() =>
    Math.min((this.page() + 1) * this.size(), this.totalElements()),
  );
  readonly visiblePages = computed(() => {
    const total = this.totalPages();
    const start = Math.max(0, Math.min(this.page() - 2, total - 5));
    return Array.from({ length: Math.min(5, total) }, (_, index) => start + index);
  });
}

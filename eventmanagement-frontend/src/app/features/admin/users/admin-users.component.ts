import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import {
  AdminUserCreateRequest,
  AdminUserUpdateRequest,
  RequesterType,
  REQUESTER_TYPE_OPTIONS,
  USER_FUNCTION_FILTER_OPTIONS,
  User,
  UserFunctionFilter,
  userRoleLabel,
} from '../../../core/models/api.models';
import { AdminUserService } from '../../../core/services/domain.services';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PageHeaderComponent, ViewStateComponent } from '../../../shared/components/ui.component';

type UserStatusFilter = '' | 'ACTIVE' | 'INACTIVE';

/** Mirrors the backend rule: BCrypt hashes at most 72 bytes of UTF-8. */
function isAcceptablePassword(password: string): boolean {
  return [...password].length >= 8 && new TextEncoder().encode(password).length <= 72;
}

@Component({
  selector: 'app-admin-users',
  imports: [
    ReactiveFormsModule,
    IconComponent,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Gestion des utilisateurs"
      subtitle="Comptes AIAC, fonctions métier et accès à la plateforme."
      eyebrow="Administration"
    >
      <button class="btn btn-primary" type="button" (click)="openCreate()">
        <app-icon name="plus" />Ajouter un utilisateur
      </button>
    </app-page-header>

    <section class="filters" aria-label="Filtres des utilisateurs">
      <label class="search-field">
        <span class="sr-only">Rechercher par nom ou email</span>
        <app-icon name="search" />
        <input
          class="form-control"
          type="search"
          [value]="search()"
          (input)="searchInput($any($event.target).value)"
          placeholder="Rechercher nom ou email…"
        />
      </label>
      <label
        ><span class="sr-only">Filtrer par rôle ou fonction</span
        ><select
          class="form-control"
          [value]="functionFilter()"
          (change)="changeFunction($any($event.target).value)"
        >
          <option value="">Tous les rôles</option>
          @for (option of functionFilterOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select></label
      >
      <label
        ><span class="sr-only">Filtrer par statut</span
        ><select
          class="form-control"
          [value]="statusFilter()"
          (change)="changeStatusFilter($any($event.target).value)"
        >
          <option value="">Tous les statuts</option>
          <option value="ACTIVE">Actifs</option>
          <option value="INACTIVE">Inactifs</option>
        </select></label
      >
    </section>

    <app-view-state [loading]="loading()" [error]="error()" (retry)="load()" />
    @if (!loading() && !error() && users().length) {
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Email</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (user of users(); track user.id) {
              <tr>
                <td>
                  <div class="identity">
                    <span class="avatar">{{ initials(user) }}</span
                    ><strong>{{ user.fullName }}</strong>
                  </div>
                </td>
                <td>
                  <a class="email" [href]="'mailto:' + user.email">{{ user.email }}</a>
                </td>
                <td>
                  <span class="role-label">{{ displayRole(user) }}</span>
                </td>
                <td>
                  <app-status-badge
                    [status]="user.enabled ? 'ACCOUNT_ACTIVE' : 'ACCOUNT_INACTIVE'"
                  />
                </td>
                <td>
                  <div class="actions">
                    <button
                      type="button"
                      class="btn btn-secondary compact"
                      (click)="openEdit(user)"
                    >
                      Modifier
                    </button>
                    @if (user.role !== 'ADMIN') {
                      <button
                        type="button"
                        class="btn compact"
                        [class.btn-danger]="user.enabled"
                        [class.btn-secondary]="!user.enabled"
                        [disabled]="busyUserId() === user.id"
                        (click)="toggleStatus(user)"
                      >
                        {{ user.enabled ? 'Désactiver' : 'Réactiver' }}
                      </button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        itemLabel="utilisateurs"
        (pageChange)="changePage($event)"
        (sizeChange)="changeSize($event)"
      />
    } @else if (!loading() && !error()) {
      <app-view-state
        [empty]="true"
        emptyTitle="Aucun utilisateur"
        emptyText="Aucun compte ne correspond aux critères sélectionnés."
      />
    }

    @if (dialogOpen()) {
      <div class="backdrop" (click)="closeDialog()">
        <section
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-dialog-title"
          (click)="$event.stopPropagation()"
        >
          <header>
            <div>
              <span class="eyebrow">{{ editingUser() ? 'Modification' : 'Nouveau compte' }}</span>
              <h2 id="user-dialog-title">
                {{ editingUser() ? 'Modifier un utilisateur' : 'Ajouter un utilisateur' }}
              </h2>
            </div>
            <button type="button" class="close-dialog" (click)="closeDialog()" aria-label="Fermer">
              ×
            </button>
          </header>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <label class="form-field"
                ><span>Prénom</span
                ><input
                  class="form-control"
                  formControlName="firstName"
                  autocomplete="given-name"
                />
                @if (invalid('firstName')) {
                  <small class="field-error">Le prénom est obligatoire.</small>
                }
              </label>
              <label class="form-field"
                ><span>Nom</span
                ><input
                  class="form-control"
                  formControlName="lastName"
                  autocomplete="family-name"
                />
                @if (invalid('lastName')) {
                  <small class="field-error">Le nom est obligatoire.</small>
                }
              </label>
              <label class="form-field full"
                ><span>Email</span
                ><input
                  class="form-control"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                />
                @if (invalid('email')) {
                  <small class="field-error">Saisissez une adresse email valide.</small>
                }
              </label>
              @if (editingUser()?.role !== 'ADMIN') {
                <label class="form-field full"
                  ><span>Fonction</span
                  ><select class="form-control" formControlName="requesterType">
                    <option value="">Sélectionner une fonction</option>
                    @for (option of requesterTypeOptions; track option.value) {
                      <option [value]="option.value">{{ option.label }}</option>
                    }
                  </select>
                  @if (functionInvalid()) {
                    <small class="field-error">La fonction est obligatoire.</small>
                  }
                </label>
              } @else {
                <div class="form-field full">
                  <span>Rôle</span>
                  <div class="readonly-role">Administrateur</div>
                </div>
              }
              @if (!editingUser()) {
                <label class="form-field"
                  ><span>Mot de passe temporaire</span
                  ><input
                    class="form-control"
                    type="password"
                    formControlName="password"
                    autocomplete="new-password"
                  />
                  @if (passwordInvalid()) {
                    <small class="field-error"
                      >Entre 8 caractères et 72 octets (les accents comptent double).</small
                    >
                  }
                </label>
                <label class="form-field"
                  ><span>Confirmation</span
                  ><input
                    class="form-control"
                    type="password"
                    formControlName="passwordConfirmation"
                    autocomplete="new-password"
                  />
                  @if (confirmationInvalid()) {
                    <small class="field-error">Les mots de passe doivent correspondre.</small>
                  }
                </label>
                <label class="check full"
                  ><input type="checkbox" formControlName="enabled" />Compte actif</label
                >
              }
            </div>
            @if (formError()) {
              <p class="form-error" role="alert">{{ formError() }}</p>
            }
            <div class="form-actions">
              <button class="btn btn-secondary" type="button" (click)="closeDialog()">
                Annuler</button
              ><button class="btn btn-primary" type="submit" [disabled]="saving()">
                @if (saving()) {
                  <span class="loading-spinner"></span>
                }
                {{ editingUser() ? 'Enregistrer' : 'Ajouter l’utilisateur' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
  styles: [
    `
      .filters {
        display: grid;
        grid-template-columns: minmax(260px, 1fr) 220px 190px;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .filters .form-control {
        max-width: none;
      }
      .search-field {
        position: relative;
      }
      .search-field app-icon {
        position: absolute;
        left: 0.8rem;
        top: 50%;
        transform: translateY(-50%);
        z-index: 1;
        color: var(--aiac-muted);
      }
      .search-field input {
        padding-left: 2.6rem;
      }
      .identity {
        display: flex;
        align-items: center;
        gap: 0.7rem;
      }
      .avatar {
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: var(--aiac-light-blue);
        color: var(--aiac-accent);
        font-size: 0.76rem;
        font-weight: 850;
      }
      .email {
        color: var(--aiac-accent);
        text-decoration: none;
      }
      .role-label {
        font-weight: 750;
        color: var(--aiac-heading);
      }
      .compact {
        min-height: 36px;
        padding: 0.42rem 0.7rem;
        font-size: 0.78rem;
      }
      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 900;
        display: grid;
        place-items: center;
        padding: 1rem;
        background: rgba(5, 18, 34, 0.58);
      }
      .dialog {
        width: min(680px, 100%);
        max-height: calc(100vh - 2rem);
        overflow: auto;
        padding: 1.4rem;
        background: var(--aiac-surface);
        border-radius: 18px;
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
      }
      .dialog header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid var(--aiac-border);
      }
      .dialog h2 {
        margin: 0.2rem 0 0;
        color: var(--aiac-heading);
      }
      .close-dialog {
        border: 0;
        background: transparent;
        font-size: 1.7rem;
        color: var(--aiac-muted);
      }
      form {
        padding-top: 1rem;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
      }
      .full {
        grid-column: 1/-1;
      }
      .form-field > span {
        font-weight: 700;
        font-size: 0.86rem;
      }
      .readonly-role {
        min-height: 46px;
        display: flex;
        align-items: center;
        padding: 0.7rem 0.8rem;
        border-radius: 10px;
        background: var(--aiac-background);
        color: var(--aiac-heading);
        font-weight: 750;
      }
      .check {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        font-weight: 700;
      }
      .check input {
        width: 18px;
        height: 18px;
      }
      .form-error {
        margin: 1rem 0 0;
        padding: 0.7rem;
        border-radius: 9px;
        background: var(--tone-danger-bg);
        color: var(--tone-danger-fg);
      }
      .form-actions {
        justify-content: flex-end;
        margin-top: 1.2rem;
      }
      @media (max-width: 850px) {
        .filters {
          grid-template-columns: 1fr 1fr;
        }
        .search-field {
          grid-column: 1/-1;
        }
      }
      @media (max-width: 600px) {
        .filters,
        .form-grid {
          grid-template-columns: 1fr;
        }
        .search-field,
        .full {
          grid-column: auto;
        }
        .dialog {
          padding: 1rem;
        }
      }
    `,
  ],
})
export class AdminUsersComponent {
  private readonly usersApi = inject(AdminUserService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly searchChanges = new Subject<string>();

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly search = signal('');
  readonly functionFilter = signal<'' | UserFunctionFilter>('');
  readonly statusFilter = signal<UserStatusFilter>('');
  readonly dialogOpen = signal(false);
  readonly editingUser = signal<User | null>(null);
  readonly saving = signal(false);
  readonly busyUserId = signal<number | null>(null);
  readonly formError = signal('');
  readonly displayRole = userRoleLabel;
  readonly functionFilterOptions = USER_FUNCTION_FILTER_OPTIONS;
  readonly requesterTypeOptions = REQUESTER_TYPE_OPTIONS;

  readonly form = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(190)],
    }),
    requesterType: new FormControl<'' | RequesterType>('', { nonNullable: true }),
    password: new FormControl('', { nonNullable: true }),
    passwordConfirmation: new FormControl('', { nonNullable: true }),
    enabled: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    this.searchChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((value) => this.updateQuery({ search: value.trim() || null, page: 0 }));
    this.route.queryParamMap.subscribe((params) => {
      const requestedSize = Number(params.get('size') ?? 10);
      this.search.set(params.get('search') ?? '');
      this.functionFilter.set(this.parseFunction(params.get('function')));
      this.statusFilter.set(this.parseStatus(params.get('status')));
      this.page.set(Math.max(0, Number(params.get('page') ?? 0) || 0));
      this.size.set([10, 20, 50].includes(requestedSize) ? requestedSize : 10);
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    const status = this.statusFilter();
    this.usersApi
      .list({
        page: this.page(),
        size: this.size(),
        sort: 'lastName,asc',
        search: this.search(),
        function: this.functionFilter() || undefined,
        enabled: status === 'ACTIVE' ? true : status === 'INACTIVE' ? false : undefined,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.users.set(response.content);
          this.page.set(response.page);
          this.size.set(response.size);
          this.totalElements.set(response.totalElements);
          this.totalPages.set(response.totalPages);
        },
        error: (error) => this.error.set(mapApiError(error).message),
      });
  }

  searchInput(value: string): void {
    this.searchChanges.next(value);
  }
  changeFunction(value: string): void {
    this.updateQuery({ function: value || null, page: 0 });
  }
  changeStatusFilter(value: string): void {
    this.updateQuery({ status: value || null, page: 0 });
  }
  changePage(page: number): void {
    this.updateQuery({ page });
  }
  changeSize(size: number): void {
    this.updateQuery({ size, page: 0 });
  }

  openCreate(): void {
    this.editingUser.set(null);
    this.formError.set('');
    this.form.reset({
      firstName: '',
      lastName: '',
      email: '',
      requesterType: '',
      password: '',
      passwordConfirmation: '',
      enabled: true,
    });
    this.dialogOpen.set(true);
  }

  openEdit(user: User): void {
    this.editingUser.set(user);
    this.formError.set('');
    this.form.reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      requesterType: user.requesterType ?? '',
      password: '',
      passwordConfirmation: '',
      enabled: user.enabled,
    });
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    if (!this.saving()) this.dialogOpen.set(false);
  }

  save(): void {
    const current = this.editingUser();
    const value = this.form.getRawValue();
    this.form.markAllAsTouched();
    if (
      this.form.controls.firstName.invalid ||
      this.form.controls.lastName.invalid ||
      this.form.controls.email.invalid ||
      ((!current || current.role === 'MEMBER') && !value.requesterType) ||
      (!current &&
        (!isAcceptablePassword(value.password) || value.password !== value.passwordConfirmation))
    )
      return;
    this.saving.set(true);
    this.formError.set('');
    const request = current
      ? this.usersApi.update(current.id, {
          firstName: value.firstName,
          lastName: value.lastName,
          email: value.email,
          requesterType: current.role === 'ADMIN' ? null : (value.requesterType as RequesterType),
        } satisfies AdminUserUpdateRequest)
      : this.usersApi.create({
          firstName: value.firstName,
          lastName: value.lastName,
          email: value.email,
          requesterType: value.requesterType as RequesterType,
          password: value.password,
          enabled: value.enabled,
        } satisfies AdminUserCreateRequest);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.dialogOpen.set(false);
        this.toast.show(current ? 'Utilisateur modifié.' : 'Utilisateur ajouté.');
        this.load();
      },
      error: (error) => this.formError.set(mapApiError(error).message),
    });
  }

  toggleStatus(user: User): void {
    if (user.role === 'ADMIN' || this.busyUserId() !== null) return;
    this.busyUserId.set(user.id);
    this.usersApi
      .changeStatus(user.id, !user.enabled)
      .pipe(finalize(() => this.busyUserId.set(null)))
      .subscribe({
        next: (updated) => {
          this.toast.show(updated.enabled ? 'Utilisateur réactivé.' : 'Utilisateur désactivé.');
          this.load();
        },
        error: (error) => this.toast.show(mapApiError(error).message, 'error'),
      });
  }

  invalid(name: 'firstName' | 'lastName' | 'email'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
  functionInvalid(): boolean {
    return this.form.controls.requesterType.touched && !this.form.controls.requesterType.value;
  }
  passwordInvalid(): boolean {
    return (
      this.form.controls.password.touched &&
      !isAcceptablePassword(this.form.controls.password.value)
    );
  }
  confirmationInvalid(): boolean {
    return (
      this.form.controls.passwordConfirmation.touched &&
      this.form.controls.password.value !== this.form.controls.passwordConfirmation.value
    );
  }
  initials(user: User): string {
    return `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();
  }

  @HostListener('document:keydown.escape')
  escape(): void {
    this.closeDialog();
  }

  private updateQuery(queryParams: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
  private parseFunction(value: string | null): '' | UserFunctionFilter {
    return USER_FUNCTION_FILTER_OPTIONS.some((option) => option.value === value)
      ? (value as UserFunctionFilter)
      : '';
  }
  private parseStatus(value: string | null): UserStatusFilter {
    return value === 'ACTIVE' || value === 'INACTIVE' ? value : '';
  }
}

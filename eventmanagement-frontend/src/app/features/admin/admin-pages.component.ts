import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { mapApiError } from '../../core/api/api-error';
import {
  Event,
  EventParticipantsResponse,
  Participation,
  Reservation,
  ReservationStatus,
  Room,
  RoomTypeOption,
  RoomUpsertRequest,
  requesterTypeLabel,
} from '../../core/models/api.models';
import {
  EventService,
  ParticipationService,
  ReservationService,
  RoomService,
} from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import {
  ConfirmDialogComponent,
  PageHeaderComponent,
  ViewStateComponent,
} from '../../shared/components/ui.component';
import { EventParticipantsDialogComponent } from '../../shared/components/event-participants-dialog.component';
import { ParticipantPreviewComponent } from '../../shared/components/participant-preview.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { canCancel, eventDisplayStatus } from '../member/event-participation.policy';

function pageValue<T>(
  value: { content: T[]; page: number; totalElements: number; totalPages: number } | T[],
) {
  return Array.isArray(value)
    ? { content: value, page: 0, totalElements: value.length, totalPages: value.length ? 1 : 0 }
    : value;
}

@Component({
  selector: 'app-admin-rooms',
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Gestion des salles"
      [subtitle]="
        selectedRoomTypeLabel()
          ? 'Type : ' + selectedRoomTypeLabel()
          : 'Créez, mettez à jour et désactivez les espaces.'
      "
      ><button class="btn btn-primary" (click)="openCreate()">
        Ajouter une salle
      </button></app-page-header
    >
    <section class="room-summary" aria-label="Synthèse des salles">
      <div>
        <strong>{{ totalElements() }}</strong
        ><span>Résultats</span>
      </div>
      <div>
        <strong>{{ rooms().length }}</strong
        ><span>Sur cette page</span>
      </div>
      <div>
        <strong>{{ activeCount() }}</strong
        ><span>Actives sur la page</span>
      </div>
    </section>
    <div class="toolbar">
      <input
        class="form-control"
        type="search"
        placeholder="Rechercher…"
        aria-label="Rechercher une salle"
        [value]="query()"
        (input)="changeRoomFilter('search', $any($event.target).value)"
      /><select
        class="form-control filter"
        aria-label="Filtrer par type"
        [value]="typeFilter()"
        (change)="changeRoomFilter('type', $any($event.target).value)"
      >
        <option value="all" [selected]="typeFilter() === 'all'">Tous les types</option>
        @for (type of roomTypes(); track type.value) {
          <option [value]="type.value" [selected]="typeFilter() === type.value">
            {{ type.label }}
          </option>
        }</select
      ><select
        class="form-control filter"
        aria-label="Filtrer par statut"
        [value]="activeFilter()"
        (change)="changeRoomFilter('active', $any($event.target).value)"
      >
        <option value="all">Toutes</option>
        <option value="active">Actives</option>
        <option value="inactive">Inactives</option></select
      ><select
        class="form-control filter"
        aria-label="Trier les salles"
        [value]="sortOption()"
        (change)="changeRoomFilter('sort', $any($event.target).value)"
      >
        <option value="number,asc">Numéro</option>
        <option value="type,asc">Type</option>
        <option value="capacity,desc">Capacité</option>
      </select>
    </div>
    <app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && filtered().length === 0"
      emptyTitle="Aucune salle"
      (retry)="load()"
    />
    @if (!loading() && !error() && filtered().length) {
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Numéro</th>
              <th>Type</th>
              <th>Capacité</th>
              <th>Emplacement</th>
              <th>Équipements</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (room of filtered(); track room.id) {
              <tr>
                <td>
                  <strong>{{ room.number }}</strong>
                </td>
                <td>{{ room.type }}</td>
                <td>{{ room.capacity }}</td>
                <td>{{ room.location }}</td>
                <td>{{ room.equipment || '—' }}</td>
                <td><app-status-badge [status]="room.active ? 'ACTIVE' : 'INACTIVE'" /></td>
                <td>
                  <div class="actions">
                    <button class="btn btn-secondary" (click)="openEdit(room)">Modifier</button>
                    @if (room.active) {
                      <button class="btn btn-danger" (click)="deactivateTarget.set(room)">
                        Désactiver
                      </button>
                    } @else {
                      <button
                        class="btn btn-secondary"
                        [disabled]="saving()"
                        (click)="reactivate(room)"
                      >
                        Réactiver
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
        (pageChange)="changeRoomPage($event)"
        (sizeChange)="changeRoomSize($event)"
      />
    }
    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()">
        <form
          class="modal"
          [formGroup]="form"
          (ngSubmit)="save()"
          (click)="$event.stopPropagation()"
        >
          <div class="modal-head">
            <div>
              <span class="eyebrow">Administration</span>
              <h2>{{ editing() ? 'Modifier la salle' : 'Nouvelle salle' }}</h2>
            </div>
            <button type="button" (click)="closeEditor()" aria-label="Fermer">×</button>
          </div>
          <div class="grid grid-2">
            <div class="form-field">
              <label for="number">Numéro</label
              ><input id="number" class="form-control" formControlName="number" maxlength="50" />
            </div>
            <div class="form-field">
              <label for="type">Type</label
              ><select id="type" class="form-control" formControlName="type">
                <option value="">Choisir un type</option>
                @if (editing() && !knownType(editing()!.type)) {
                  <option [value]="editing()!.type">{{ editing()!.type }} (type existant)</option>
                }
                @for (type of roomTypes(); track type.value) {
                  <option [value]="type.value">{{ type.label }}</option>
                }
              </select>
            </div>
            <div class="form-field">
              <label for="capacity">Capacité</label
              ><input
                id="capacity"
                class="form-control"
                type="number"
                min="1"
                max="10000"
                formControlName="capacity"
              />
            </div>
            <div class="form-field">
              <label for="location">Emplacement</label
              ><input
                id="location"
                class="form-control"
                formControlName="location"
                maxlength="255"
              />
            </div>
            <div class="form-field full">
              <label for="equipment">Équipements</label
              ><textarea
                id="equipment"
                class="form-control"
                formControlName="equipment"
                maxlength="1000"
              ></textarea>
            </div>
            <label class="checkbox full"
              ><input type="checkbox" formControlName="active" /> Salle active</label
            >
          </div>
          @if (form.invalid && form.touched) {
            <p class="field-error">Vérifiez les champs obligatoires et la capacité.</p>
          }
          @if (formError()) {
            <p class="field-error" role="alert">{{ formError() }}</p>
          }
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" (click)="closeEditor()">Annuler</button
            ><button class="btn btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="loading-spinner"></span>
              }
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    }
    <app-confirm-dialog
      [open]="!!deactivateTarget()"
      [title]="'Désactiver la salle ' + (deactivateTarget()?.number ?? '') + ' ?'"
      message="Cette salle ne pourra plus être utilisée pour de nouvelles réservations. Les données existantes sont conservées."
      confirmLabel="Désactiver"
      [danger]="true"
      [busy]="saving()"
      (cancel)="deactivateTarget.set(null)"
      (confirm)="deactivate()"
    />`,
  styles: [
    `
      .filter {
        max-width: 180px;
      }
      .room-summary {
        display: grid;
        grid-template-columns: repeat(3, minmax(120px, 180px));
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .room-summary div {
        display: grid;
        padding: 0.85rem 1rem;
        background: var(--aiac-surface);
        border: 1px solid var(--aiac-border);
        border-radius: 12px;
      }
      .room-summary strong {
        font-size: 1.35rem;
        color: var(--aiac-heading);
      }
      .room-summary span {
        font-size: 0.78rem;
        color: var(--aiac-muted);
      }
      .backdrop {
        position: fixed;
        inset: 0;
        background: rgba(5, 18, 34, 0.58);
        display: grid;
        place-items: center;
        padding: 1rem;
        z-index: 800;
      }
      .modal {
        width: min(680px, 100%);
        max-height: calc(100vh - 2rem);
        overflow: auto;
        background: var(--aiac-surface);
        border-radius: 18px;
        padding: 1.4rem;
      }
      .modal-head {
        display: flex;
        justify-content: space-between;
      }
      .modal-head h2 {
        margin: 0.2rem 0 1rem;
      }
      .modal-head button {
        border: 0;
        background: transparent;
        font-size: 1.7rem;
      }
      .full {
        grid-column: 1/-1;
      }
      .checkbox {
        display: flex;
        gap: 0.5rem;
        align-items: center;
        font-weight: 700;
      }
      @media (max-width: 600px) {
        .room-summary {
          grid-template-columns: 1fr 1fr;
        }
        .room-summary div:first-child {
          grid-column: 1/-1;
        }
        .modal .grid {
          grid-template-columns: 1fr;
        }
        .full {
          grid-column: auto;
        }
      }
    `,
  ],
})
export class AdminRoomsComponent {
  private readonly api = inject(RoomService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  readonly rooms = signal<Room[]>([]);
  readonly roomTypes = signal<RoomTypeOption[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly query = signal('');
  readonly activeFilter = signal('all');
  readonly typeFilter = signal('all');
  readonly sortOption = signal('number,asc');
  readonly editorOpen = signal(false);
  readonly editing = signal<Room | null>(null);
  readonly deactivateTarget = signal<Room | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly activeCount = computed(() => this.rooms().filter((room) => room.active).length);
  readonly selectedRoomTypeLabel = computed(
    () => this.roomTypes().find((type) => type.value === this.typeFilter())?.label ?? '',
  );
  readonly filtered = computed(() => {
    const q = this.query().toLowerCase(),
      status = this.activeFilter(),
      type = this.typeFilter();
    return this.rooms().filter(
      (r) =>
        `${r.number} ${r.type} ${r.location}`.toLowerCase().includes(q) &&
        (status === 'all' || r.active === (status === 'active')) &&
        (type === 'all' ||
          r.type === type ||
          this.roomTypes().some((option) => option.value === type && option.label === r.type)),
    );
  });
  readonly form = new FormGroup({
    number: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50)],
    }),
    type: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    capacity: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(10000)],
    }),
    equipment: new FormControl<string | null>(null, [Validators.maxLength(1000)]),
    location: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    active: new FormControl(true, { nonNullable: true }),
  });
  constructor() {
    if (this.route) {
      this.route.queryParamMap.subscribe((params) => {
        this.typeFilter.set(params.get('type') ?? 'all');
        this.query.set(params.get('room') ?? params.get('search') ?? '');
        this.activeFilter.set(params.get('active') ?? 'all');
        this.sortOption.set(params.get('sort') ?? 'number,asc');
        this.page.set(Math.max(0, Number(params.get('page')) || 0));
        this.size.set(Math.max(1, Number(params.get('size')) || 10));
        this.load();
      });
    } else {
      this.load();
    }
    this.api.typeCatalog().subscribe({
      next: (types) => this.roomTypes.set(types),
      error: (e) => this.toast.show(mapApiError(e).message, 'error'),
    });
  }
  knownType(value: string): boolean {
    return this.roomTypes().some((type) => type.value === value || type.label === value);
  }
  private typeValue(value: string): string {
    return (
      this.roomTypes().find((type) => type.label === value || type.value === value)?.value ?? value
    );
  }
  load(): void {
    this.loading.set(true);
    this.api
      .list({
        page: this.page(),
        size: this.size(),
        search: this.query(),
        type: this.typeFilter() === 'all' ? undefined : this.typeFilter(),
        active: this.activeFilter() === 'all' ? undefined : this.activeFilter() === 'active',
        sort: this.sortOption(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.rooms.set(result.content);
          this.page.set(result.page);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changeRoomFilter(kind: 'search' | 'type' | 'active' | 'sort', value: string): void {
    if (kind === 'search') this.query.set(value);
    if (kind === 'type') this.typeFilter.set(value);
    if (kind === 'active') this.activeFilter.set(value);
    if (kind === 'sort') this.sortOption.set(value);
    this.page.set(0);
    this.syncRoomUrl();
  }
  changeRoomPage(page: number): void {
    this.page.set(page);
    this.syncRoomUrl();
  }
  changeRoomSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.syncRoomUrl();
  }
  private syncRoomUrl(): void {
    if (!this.router || !this.route) {
      this.load();
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        type: this.typeFilter() === 'all' ? null : this.typeFilter(),
        search: this.query().trim() || null,
        room: null,
        active: this.activeFilter() === 'all' ? null : this.activeFilter(),
        sort: this.sortOption() === 'number,asc' ? null : this.sortOption(),
        page: this.page(),
        size: this.size() === 10 ? null : this.size(),
      },
      queryParamsHandling: 'merge',
    });
  }
  openCreate(): void {
    this.editing.set(null);
    this.form.reset({
      number: '',
      type: '',
      capacity: 1,
      equipment: null,
      location: '',
      active: true,
    });
    this.editorOpen.set(true);
  }
  openEdit(r: Room): void {
    this.editing.set(r);
    this.form.reset({
      number: r.number,
      type: this.typeValue(r.type),
      capacity: r.capacity,
      equipment: r.equipment,
      location: r.location,
      active: r.active,
    });
    this.editorOpen.set(true);
  }
  closeEditor(): void {
    if (!this.saving()) this.editorOpen.set(false);
  }
  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue() as RoomUpsertRequest,
      current = this.editing();
    this.saving.set(true);
    this.formError.set('');
    const action = current ? this.api.update(current.id, value) : this.api.create(value);
    action.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (room) => {
        this.rooms.update((items) =>
          current
            ? items.map((i) => (i.id === room.id ? room : i))
            : [...items, room].sort((a, b) => a.number.localeCompare(b.number)),
        );
        this.editorOpen.set(false);
        this.toast.show(current ? 'Salle modifiée.' : 'Salle créée.');
      },
      error: (e) => this.formError.set(mapApiError(e).message),
    });
  }
  deactivate(): void {
    const room = this.deactivateTarget();
    if (!room || this.saving()) return;
    this.saving.set(true);
    this.api
      .deactivate(room.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.rooms.update((items) =>
            items.map((i) => (i.id === room.id ? { ...i, active: false } : i)),
          );
          this.deactivateTarget.set(null);
          this.toast.show('Salle désactivée.');
        },
        error: (e) => this.toast.show(mapApiError(e).message, 'error'),
      });
  }
  reactivate(room: Room): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.api
      .update(room.id, {
        number: room.number,
        type: this.typeValue(room.type),
        capacity: room.capacity,
        equipment: room.equipment,
        location: room.location,
        active: true,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (updated) => {
          this.rooms.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.toast.show('Salle réactivée.');
        },
        error: (error) => this.toast.show(mapApiError(error).message, 'error'),
      });
  }
}

@Component({
  selector: 'app-admin-reservations',
  imports: [
    DatePipe,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Gestion des réservations"
      subtitle="Examinez et traitez les demandes des demandeurs AIAC."
    />
    <div class="toolbar">
      <input
        class="form-control"
        type="search"
        placeholder="Demandeur, titre, salle…"
        aria-label="Rechercher"
        [value]="query()"
        (input)="changeReservationFilter('search', $any($event.target).value)"
      /><select
        class="form-control filter"
        aria-label="Filtrer par statut"
        [value]="statusFilter()"
        (change)="changeReservationFilter('status', $any($event.target).value)"
      >
        <option value="ALL">Tous les statuts</option>
        <option value="PENDING">En attente</option>
        <option value="APPROVED">Approuvées</option>
        <option value="REJECTED">Refusées</option>
        <option value="CANCELLED">Annulées</option></select
      ><input
        class="form-control filter"
        type="date"
        aria-label="Filtrer par date"
        [value]="dateFilter()"
        (change)="changeReservationFilter('date', $any($event.target).value)"
      /><select
        class="form-control filter"
        aria-label="Trier les demandes"
        [value]="sortOption()"
        (change)="changeReservationFilter('sort', $any($event.target).value)"
      >
        <option value="createdAt,desc">Plus récentes</option>
        <option value="createdAt,asc">Plus anciennes</option>
        <option value="requestedDate,asc">Date événement</option>
      </select>
    </div>
    <app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && filtered().length === 0"
      emptyTitle="Aucune demande"
      (retry)="load()"
    />
    @if (!loading() && !error() && filtered().length) {
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Demande</th>
              <th>Demandeur</th>
              <th>Fonction</th>
              <th>Type demandé</th>
              <th>Salle attribuée</th>
              <th>Créneau</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (item of filtered(); track item.id) {
              <tr>
                <td>
                  <strong>{{ item.eventTitle }}</strong
                  ><br /><small class="muted">{{ item.eventDescription }}</small>
                </td>
                <td>
                  {{ item.organizerFullName }}<br /><small class="muted">{{
                    item.organizerEmail
                  }}</small>
                </td>
                <td>{{ requesterLabel(item.organizerRequesterType) }}</td>
                <td>{{ item.requestedRoomType }}</td>
                <td>
                  @if (item.roomNumber) {
                    <strong>{{ item.roomNumber }}</strong
                    ><br /><small class="muted">{{ item.roomLocation }}</small>
                  } @else {
                    <span class="muted">Non attribuée</span>
                  }
                </td>
                <td>
                  {{ item.requestedDate | date: 'dd/MM/yyyy' }}<br />{{
                    item.startTime.slice(0, 5)
                  }}–{{ item.endTime.slice(0, 5) }}
                </td>
                <td><app-status-badge [status]="item.status" /></td>
                <td>
                  @if (item.status === 'PENDING') {
                    <div class="actions">
                      <button class="btn btn-primary" (click)="ask(item, 'APPROVED')">
                        Approuver</button
                      ><button class="btn btn-danger" (click)="ask(item, 'REJECTED')">
                        Refuser
                      </button>
                    </div>
                  } @else {
                    <span class="muted">Traitée</span>
                  }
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
        (pageChange)="changeReservationPage($event)"
        (sizeChange)="changeReservationSize($event)"
      />
    }
    @if (selected()) {
      <div class="decision-backdrop" (click)="close()">
        <section class="card decision-panel" (click)="$event.stopPropagation()">
          <h2>{{ decision() === 'APPROVED' ? 'Attribuer une salle' : 'Refuser la demande' }}</h2>
          <p>
            Type demandé : <strong>{{ selected()!.requestedRoomType }}</strong>
          </p>
          @if (decision() === 'APPROVED') {
            @if (roomsLoading()) {
              <p>Chargement des salles compatibles…</p>
            } @else {
              <div class="compatible-rooms">
                @for (room of compatibleRooms(); track room.id) {
                  <label class="room-choice"
                    ><input
                      type="radio"
                      name="room"
                      [value]="room.id"
                      [checked]="selectedRoomId() === room.id"
                      [disabled]="availability().get(room.id) === false"
                      (change)="selectRoom(room)"
                    /><span
                      ><strong>{{ room.number }}</strong> · {{ room.type }}<br /><small
                        >{{ room.capacity }} places · {{ room.location }} ·
                        {{ room.equipment || 'Aucun équipement renseigné' }}</small
                      ><br /><small [class.error-text]="availability().get(room.id) === false">{{
                        availability().get(room.id) === false ? 'Indisponible' : 'Disponible'
                      }}</small></span
                    ></label
                  >
                } @empty {
                  <p class="error-text">Aucune salle active compatible.</p>
                }
              </div>
            }
          }
          @if (decision() === 'REJECTED') {
            <label for="rejectionReason">Motif du refus</label
            ><textarea
              id="rejectionReason"
              class="form-control"
              maxlength="2000"
              [value]="rejectionReason()"
              (input)="rejectionReason.set($any($event.target).value)"
            ></textarea>
            @if (!rejectionReason().trim()) {
              <p class="field-error">Le motif du refus est obligatoire.</p>
            }
          }
          @if (decision() === 'APPROVED' && !selectedRoomId()) {
            <p class="field-error">Sélectionnez une salle disponible avant d’approuver.</p>
          }
          <div class="form-actions">
            <button class="btn btn-secondary" (click)="close()">Annuler</button
            ><button
              class="btn"
              [class.btn-primary]="decision() === 'APPROVED'"
              [class.btn-danger]="decision() === 'REJECTED'"
              [disabled]="
                busy() ||
                (decision() === 'APPROVED' && !selectedRoomId()) ||
                (decision() === 'REJECTED' && !rejectionReason().trim())
              "
              (click)="decide()"
            >
              {{ decision() === 'APPROVED' ? 'Approuver la demande' : 'Refuser la demande' }}
            </button>
          </div>
        </section>
      </div>
    }`,
  styles: [
    `
      .filter {
        max-width: 210px;
      }
      .decision-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(5, 18, 34, 0.58);
        display: grid;
        place-items: center;
        padding: 1rem;
        z-index: 1000;
      }
      .decision-panel {
        width: min(680px, 100%);
        max-height: 90vh;
        overflow: auto;
      }
      .compatible-rooms {
        display: grid;
        gap: 0.6rem;
        margin: 1rem 0;
      }
      .room-choice {
        display: flex;
        gap: 0.7rem;
        padding: 0.75rem;
        border: 1px solid var(--aiac-border);
        border-radius: 10px;
      }
      .room-choice:has(input:checked) {
        border-color: var(--aiac-blue);
        background: var(--aiac-light-blue);
      }
      .decision-panel textarea {
        min-height: 90px;
        margin: 0.4rem 0 1rem;
      }
    `,
  ],
})
export class AdminReservationsComponent {
  private readonly api = inject(ReservationService);
  private readonly roomsApi = inject(RoomService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  readonly items = signal<Reservation[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly query = signal('');
  readonly statusFilter = signal('ALL');
  readonly dateFilter = signal('');
  readonly sortOption = signal('createdAt,desc');
  readonly selected = signal<Reservation | null>(null);
  readonly decision = signal<'APPROVED' | 'REJECTED'>('APPROVED');
  readonly busy = signal(false);
  readonly compatibleRooms = signal<Room[]>([]);
  readonly roomsLoading = signal(false);
  readonly selectedRoomId = signal<number | null>(null);
  readonly rejectionReason = signal('');
  readonly availability = signal(new Map<number, boolean>());
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly filtered = computed(() => {
    const q = this.query().toLowerCase(),
      s = this.statusFilter(),
      date = this.dateFilter();
    return this.items().filter(
      (i) =>
        `${i.eventTitle} ${i.organizerFullName} ${i.requestedRoomType} ${i.roomNumber ?? ''}`
          .toLowerCase()
          .includes(q) &&
        (s === 'ALL' || i.status === s) &&
        (!date || i.requestedDate === date),
    );
  });
  constructor() {
    if (this.route) {
      this.route.queryParamMap.subscribe((params) => {
        this.query.set(params.get('search') ?? '');
        this.statusFilter.set(params.get('status') ?? 'ALL');
        this.dateFilter.set(params.get('date') ?? '');
        this.sortOption.set(params.get('sort') ?? 'createdAt,desc');
        this.page.set(Math.max(0, Number(params.get('page')) || 0));
        this.size.set(Math.max(1, Number(params.get('size')) || 10));
        this.load();
      });
    } else this.load();
  }
  load(): void {
    this.loading.set(true);
    this.api
      .list({
        page: this.page(),
        size: this.size(),
        search: this.query(),
        status:
          this.statusFilter() === 'ALL' ? undefined : (this.statusFilter() as ReservationStatus),
        date: this.dateFilter() || undefined,
        sort: this.sortOption(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.items.set(result.content);
          this.page.set(result.page);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
          this.openLinkedReservation();
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  private openLinkedReservation(): void {
    const rawReservationId = this.route?.snapshot.queryParamMap.get('reservation');
    if (!rawReservationId) return;
    const reservationId = Number(rawReservationId);
    if (!Number.isFinite(reservationId)) return;
    const item = this.items().find((candidate) => candidate.id === reservationId);
    if (!item) {
      this.api.get(reservationId).subscribe({ next: (linked) => this.openLinkedItem(linked) });
      return;
    }
    this.openLinkedItem(item);
  }
  private openLinkedItem(item: Reservation): void {
    const decision = this.route?.snapshot.queryParamMap.get('decision');
    if (item.status === 'PENDING' && (decision === 'APPROVED' || decision === 'REJECTED')) {
      this.ask(item, decision);
    } else {
      this.query.set(item.eventTitle);
    }
  }
  changeReservationFilter(kind: 'search' | 'status' | 'date' | 'sort', value: string): void {
    if (kind === 'search') this.query.set(value);
    if (kind === 'status') this.statusFilter.set(value);
    if (kind === 'date') this.dateFilter.set(value);
    if (kind === 'sort') this.sortOption.set(value);
    this.page.set(0);
    this.syncReservationUrl();
  }
  changeReservationPage(page: number): void {
    this.page.set(page);
    this.syncReservationUrl();
  }
  changeReservationSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.syncReservationUrl();
  }
  requesterLabel = requesterTypeLabel;
  private syncReservationUrl(): void {
    if (!this.router || !this.route) {
      this.load();
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.query().trim() || null,
        status: this.statusFilter() === 'ALL' ? null : this.statusFilter(),
        date: this.dateFilter() || null,
        sort: this.sortOption() === 'createdAt,desc' ? null : this.sortOption(),
        page: this.page(),
        size: this.size() === 10 ? null : this.size(),
        reservation: null,
        decision: null,
      },
      queryParamsHandling: 'merge',
    });
  }
  ask(item: Reservation, status: 'APPROVED' | 'REJECTED'): void {
    this.selected.set(item);
    this.decision.set(status);
    this.selectedRoomId.set(null);
    this.rejectionReason.set('');
    this.compatibleRooms.set([]);
    this.availability.set(new Map());
    if (status === 'APPROVED') {
      this.roomsLoading.set(true);
      this.roomsApi
        .compatible(item.requestedRoomType)
        .pipe(finalize(() => this.roomsLoading.set(false)))
        .subscribe({
          next: (rooms) => {
            this.compatibleRooms.set(rooms);
            for (const room of rooms) {
              this.roomsApi.availability(room.id, item.requestedDate).subscribe({
                next: (value) =>
                  this.availability.update((current) => {
                    const next = new Map(current);
                    next.set(
                      room.id,
                      !value.occupiedSlots.some(
                        (slot) => slot.startTime < item.endTime && slot.endTime > item.startTime,
                      ),
                    );
                    return next;
                  }),
              });
            }
          },
          error: (e) => this.toast.show(mapApiError(e).message, 'error'),
        });
    }
  }
  selectRoom(room: Room): void {
    if (this.availability().get(room.id) !== false) this.selectedRoomId.set(room.id);
  }
  close(): void {
    if (!this.busy()) this.selected.set(null);
  }
  decide(): void {
    const item = this.selected();
    if (!item || this.busy()) return;
    const status = this.decision();
    this.busy.set(true);
    this.api
      .decide(item.id, {
        status,
        ...(status === 'APPROVED'
          ? { roomId: this.selectedRoomId()! }
          : { rejectionReason: this.rejectionReason().trim() }),
      })
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (updated) => {
          this.items.update((items) => items.map((i) => (i.id === updated.id ? updated : i)));
          this.selected.set(null);
          this.toast.show(status === 'APPROVED' ? 'Demande approuvée.' : 'Demande refusée.');
        },
        error: (e) => this.toast.show(mapApiError(e).message, 'error'),
      });
  }
}

@Component({
  selector: 'app-admin-events',
  imports: [
    DatePipe,
    PageHeaderComponent,
    ViewStateComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    EventParticipantsDialogComponent,
    ParticipantPreviewComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Gestion des événements"
      subtitle="Consultez et gérez les événements confirmés de l’Académie."
    />
    <div class="toolbar event-toolbar">
      <input
        class="form-control"
        type="search"
        placeholder="Titre, organisateur, salle…"
        aria-label="Rechercher un événement"
        [value]="eventQuery()"
        (input)="changeEventFilter('search', $any($event.target).value)"
      />
      <div class="filter-tabs" role="group" aria-label="Filtrer les événements">
        @for (filter of eventFilters; track filter.value) {
          <button
            [class.active]="eventFilter() === filter.value"
            (click)="changeEventFilter('status', filter.value)"
          >
            {{ filter.label }}
          </button>
        }
      </div>
      <select
        class="form-control sort-filter"
        aria-label="Trier les événements"
        [value]="sortOption()"
        (change)="changeEventFilter('sort', $any($event.target).value)"
      >
        <option value="reservationRequest.requestedDate,desc">Date décroissante</option>
        <option value="reservationRequest.requestedDate,asc">Date croissante</option>
        <option value="title,asc">Titre</option>
      </select>
    </div>
    <app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && filteredEvents().length === 0"
      emptyTitle="Aucun événement pour ce filtre"
      (retry)="load()"
    />
    @if (!loading() && !error() && filteredEvents().length) {
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Événement</th>
              <th>Organisateur</th>
              <th>Salle</th>
              <th>Créneau</th>
              <th>Statut</th>
              <th>Inscrits</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (item of filteredEvents(); track item.id) {
              <tr>
                <td>
                  <strong>{{ item.title }}</strong
                  ><br /><small class="muted">{{ item.description }}</small>
                </td>
                <td>
                  {{ item.organizerFullName }}<br /><small class="muted">{{
                    requesterLabel(item.organizerRequesterType)
                  }}</small>
                </td>
                <td>{{ item.roomNumber }} · {{ item.roomLocation }}</td>
                <td>
                  {{ item.date | date: 'dd/MM/yyyy' }}<br />{{ item.startTime.slice(0, 5) }}–{{
                    item.endTime.slice(0, 5)
                  }}
                </td>
                <td><app-status-badge [status]="eventDisplayStatus(item)" /></td>
                <td>
                  <app-participant-preview
                    [participants]="item.participantPreview ?? null"
                    [total]="item.participantCount ?? 0"
                    (activated)="participantsEvent.set(item)"
                  />
                </td>
                <td>
                  <div class="actions">
                    <button class="btn btn-secondary" (click)="participantsEvent.set(item)">
                      {{ participantsButtonLabel(item.participantCount) }}
                    </button>
                    @if (canCancel(item)) {
                      <button class="btn btn-danger" (click)="selected.set(item)">Annuler</button>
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
        (pageChange)="changeEventPage($event)"
        (sizeChange)="changeEventSize($event)"
      />
    }
    <app-event-participants-dialog
      [event]="participantsEvent()"
      (closed)="participantsEvent.set(null)"
      (loaded)="participantsLoaded($event)"
    /><app-confirm-dialog
      [open]="!!selected()"
      title="Annuler cet événement ?"
      message="La réservation associée sera également annulée."
      confirmLabel="Annuler l’événement"
      [danger]="true"
      [busy]="busy()"
      (cancel)="selected.set(null)"
      (confirm)="cancel()"
    />`,
  styles: [
    `
      .event-toolbar {
        align-items: flex-end;
      }
      .filter-tabs {
        display: flex;
        gap: 0.35rem;
        flex-wrap: wrap;
      }
      .filter-tabs button {
        min-height: 38px;
        padding: 0.45rem 0.7rem;
        border: 1px solid var(--aiac-border);
        border-radius: 8px;
        background: var(--aiac-surface);
        color: var(--aiac-muted);
        font-size: 0.8rem;
        font-weight: 700;
      }
      .filter-tabs button.active {
        border-color: var(--aiac-blue);
        background: var(--aiac-blue);
        color: #fff;
      }
      .sort-filter {
        max-width: 220px;
      }
      @media (max-width: 700px) {
        .event-toolbar {
          align-items: stretch;
        }
        .filter-tabs {
          overflow-x: auto;
          flex-wrap: nowrap;
          padding-bottom: 0.25rem;
        }
        .filter-tabs button {
          white-space: nowrap;
        }
        .sort-filter {
          max-width: none;
        }
      }
    `,
  ],
})
export class AdminEventsComponent {
  private readonly api = inject(EventService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  readonly items = signal<Event[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly selected = signal<Event | null>(null);
  readonly participantsEvent = signal<Event | null>(null);
  readonly eventQuery = signal('');
  readonly eventFilter = signal('ALL');
  readonly sortOption = signal('reservationRequest.requestedDate,desc');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly eventFilters = [
    { value: 'ALL', label: 'Tous' },
    { value: 'UPCOMING', label: 'À venir' },
    { value: 'ONGOING', label: 'En cours' },
    { value: 'COMPLETED', label: 'Terminés' },
    { value: 'CANCELLED', label: 'Annulés' },
  ] as const;
  readonly filteredEvents = computed(() => {
    const query = this.eventQuery().trim().toLocaleLowerCase();
    const filter = this.eventFilter();
    return this.items().filter((item) => {
      const displayStatus = eventDisplayStatus(item);
      return (
        (filter === 'ALL' || displayStatus === filter) &&
        `${item.title} ${item.organizerFullName} ${item.roomNumber} ${item.roomLocation}`
          .toLocaleLowerCase()
          .includes(query)
      );
    });
  });
  readonly busy = signal(false);
  readonly canCancel = canCancel;
  readonly eventDisplayStatus = eventDisplayStatus;
  readonly requesterLabel = requesterTypeLabel;
  constructor() {
    if (this.route) {
      this.route.queryParamMap.subscribe((params) => {
        this.eventQuery.set(params.get('search') ?? '');
        this.eventFilter.set(params.get('status') ?? 'ALL');
        this.sortOption.set(params.get('sort') ?? 'reservationRequest.requestedDate,desc');
        this.page.set(Math.max(0, Number(params.get('page')) || 0));
        this.size.set(Math.max(1, Number(params.get('size')) || 10));
        this.load();
      });
    } else this.load();
  }
  participantsButtonLabel(count?: number): string {
    return count == null
      ? 'Voir les inscrits'
      : `Voir les ${count} ${count === 1 ? 'inscrit' : 'inscrits'}`;
  }
  participantsLoaded(response: EventParticipantsResponse): void {
    this.items.update((items) =>
      items.map((item) =>
        item.id === response.eventId
          ? {
              ...item,
              participantCount: response.participantCount,
              participantPreview: response.participants.slice(0, 3).map((participant) => ({
                memberId: participant.memberId,
                fullName: participant.fullName,
              })),
            }
          : item,
      ),
    );
  }
  load(): void {
    this.loading.set(true);
    this.api
      .history({
        page: this.page(),
        size: this.size(),
        search: this.eventQuery(),
        status: this.eventFilter(),
        sort: this.sortOption(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.items.set(result.content);
          this.page.set(result.page);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changeEventFilter(kind: 'search' | 'status' | 'sort', value: string): void {
    if (kind === 'search') this.eventQuery.set(value);
    if (kind === 'status') this.eventFilter.set(value);
    if (kind === 'sort') this.sortOption.set(value);
    this.page.set(0);
    this.syncEventUrl();
  }
  changeEventPage(page: number): void {
    this.page.set(page);
    this.syncEventUrl();
  }
  changeEventSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.syncEventUrl();
  }
  private syncEventUrl(): void {
    if (!this.router || !this.route) {
      this.load();
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.eventQuery().trim() || null,
        status: this.eventFilter() === 'ALL' ? null : this.eventFilter(),
        sort:
          this.sortOption() === 'reservationRequest.requestedDate,desc' ? null : this.sortOption(),
        page: this.page(),
        size: this.size() === 10 ? null : this.size(),
      },
      queryParamsHandling: 'merge',
    });
  }
  cancel(): void {
    const event = this.selected();
    if (!event || this.busy()) return;
    this.busy.set(true);
    this.api
      .cancel(event.id)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (updated) => {
          this.items.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.selected.set(null);
          this.toast.show('Événement annulé.');
        },
        error: (e) => this.toast.show(mapApiError(e).message, 'error'),
      });
  }
}

@Component({
  selector: 'app-admin-participations',
  imports: [DatePipe, PageHeaderComponent, ViewStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Participations"
      subtitle="Inscriptions des utilisateurs aux événements confirmés."
    /><app-view-state
      [loading]="loading()"
      [error]="error()"
      [empty]="!loading() && !error() && items().length === 0"
      emptyTitle="Aucune participation"
      (retry)="load()"
    />
    @if (!loading() && !error() && items().length) {
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Participant</th>
              <th>Fonction</th>
              <th>Événement</th>
              <th>Inscription</th>
            </tr>
          </thead>
          <tbody>
            @for (item of items(); track item.id) {
              <tr>
                <td>
                  <strong>{{ item.memberFullName }}</strong
                  ><br /><small class="muted">{{ item.memberEmail }}</small>
                </td>
                <td>{{ requesterLabel(item.memberRequesterType) }}</td>
                <td>{{ item.eventTitle }}</td>
                <td>{{ item.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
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
        (pageChange)="changePage($event)"
        (sizeChange)="changeSize($event)"
      />
    }`,
  styles: [],
})
export class AdminParticipationsComponent {
  private readonly api = inject(ParticipationService);
  readonly items = signal<Participation[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly requesterLabel = requesterTypeLabel;
  constructor() {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.api
      .list({ page: this.page(), size: this.size(), sort: 'createdAt,desc' })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (v) => {
          const result = pageValue(v);
          this.items.set(result.content);
          this.page.set(result.page);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.error.set('');
        },
        error: (e) => this.error.set(mapApiError(e).message),
      });
  }
  changePage(page: number): void {
    this.page.set(page);
    this.load();
  }
  changeSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
    this.load();
  }
}

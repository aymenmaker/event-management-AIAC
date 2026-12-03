import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { mapApiError } from '../../core/api/api-error';
import { ReservationService, RoomService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { PageHeaderComponent } from '../../shared/components/ui.component';
import { RoomTypeOption } from '../../core/models/api.models';
import { requesterTypeLabel } from '../../core/models/api.models';
import { AuthService } from '../../core/auth/auth.service';

export function reservationTimeValidator(control: AbstractControl): ValidationErrors | null {
  const start = control.get('startTime')?.value as string | undefined;
  const end = control.get('endTime')?.value as string | undefined;
  return start && end && end <= start ? { invalidTime: true } : null;
}
export function uniqueRoomTypes(types: RoomTypeOption[]): RoomTypeOption[] {
  return [...new Map(types.map((type) => [type.value, type])).values()].sort((a, b) =>
    a.label.localeCompare(b.label, 'fr'),
  );
}
function todayLocal(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-reservation-form',
  imports: [ReactiveFormsModule, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-header
      title="Nouvelle demande"
      subtitle="Décrivez votre activité et indiquez le type de salle souhaité."
    />
    <div class="form-layout">
      <form class="card request-form" [formGroup]="form" (ngSubmit)="submit()">
        <div class="grid grid-2">
          <div class="form-field full">
            <label for="title">Titre de l’événement <small>(facultatif)</small></label
            ><input
              id="title"
              class="form-control"
              formControlName="eventTitle"
              maxlength="255"
            />{{ fieldError('eventTitle') }}
          </div>
          <div class="form-field full">
            <label for="description">Description</label
            ><textarea
              id="description"
              class="form-control"
              formControlName="eventDescription"
              maxlength="2000"
            ></textarea>
            @if (invalid('eventDescription')) {
              <span class="field-error">La description est obligatoire.</span>
            }
            {{ fieldError('eventDescription') }}
          </div>
          <div class="form-field">
            <label for="roomType">Type de salle souhaité</label
            ><select id="roomType" class="form-control" formControlName="requestedRoomType">
              <option value="">Choisir un type de salle</option>
              @for (type of roomTypes(); track type.value) {
                <option [value]="type.value">{{ type.label }}</option>
              }
            </select>
            @if (invalid('requestedRoomType')) {
              <span class="field-error">Choisissez un type de salle.</span>
            }
            {{ fieldError('requestedRoomType') }}
          </div>
          <div class="form-field">
            <label for="date">Date</label
            ><input
              id="date"
              class="form-control"
              type="date"
              [min]="minDate"
              formControlName="requestedDate"
            />
          </div>
          <div class="form-field">
            <label for="start">Heure de début</label
            ><input
              id="start"
              class="form-control"
              type="time"
              step="60"
              formControlName="startTime"
            />
          </div>
          <div class="form-field">
            <label for="end">Heure de fin</label
            ><input id="end" class="form-control" type="time" step="60" formControlName="endTime" />
          </div>
        </div>
        @if (
          form.hasError('invalidTime') &&
          (form.controls.startTime.touched || form.controls.endTime.touched)
        ) {
          <p class="field-error" role="alert">
            L’heure de fin doit être postérieure à l’heure de début.
          </p>
        }
        @if (apiError()) {
          <p class="api-error" role="alert">{{ apiError() }}</p>
        }
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" (click)="back()">Annuler</button
          ><button class="btn btn-primary" [disabled]="submitting()">Envoyer la demande</button>
        </div>
      </form>
      <aside class="card availability">
        <span class="eyebrow">Demandeur</span>
        <h2>{{ auth.user()?.fullName }}</h2>
        <dl>
          <div>
            <dt>Fonction</dt>
            <dd>{{ requesterLabel() }}</dd>
          </div>
        </dl>
        <hr />
        <span class="eyebrow">Attribution</span>
        <h2>Salle exacte</h2>
        <p class="muted">
          La salle exacte sera attribuée par l’administration après vérification des disponibilités.
        </p>
      </aside>
    </div>`,
  styles: [
    `
      .form-layout {
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
        gap: 1rem;
        align-items: start;
      }
      .request-form {
        display: grid;
        gap: 1rem;
      }
      .full {
        grid-column: 1/-1;
      }
      .field-error {
        display: block;
      }
      .api-error {
        padding: 0.75rem;
        border-radius: 10px;
        background: var(--tone-danger-bg);
        color: var(--tone-danger-fg);
      }
      .availability {
        position: sticky;
        top: 96px;
      }
      .availability h2 {
        font-size: 1.25rem;
        margin: 0.2rem 0 1rem;
      }
      .availability dl {
        margin: 0 0 1rem;
      }
      .availability dl div {
        display: flex;
        justify-content: space-between;
      }
      .availability dt {
        color: var(--aiac-muted);
      }
      .availability dd {
        margin: 0;
        font-weight: 750;
      }
      .availability hr {
        border: 0;
        border-top: 1px solid var(--aiac-border);
        margin: 1rem 0;
      }
      @media (max-width: 850px) {
        .form-layout {
          grid-template-columns: 1fr;
        }
        .availability {
          position: static;
        }
      }
    `,
  ],
})
export class ReservationFormComponent {
  readonly auth = inject(AuthService);
  private readonly roomsApi = inject(RoomService);
  private readonly reservationsApi = inject(ReservationService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly roomTypes = signal<RoomTypeOption[]>([]);
  readonly submitting = signal(false);
  readonly apiError = signal('');
  readonly serverFields = signal<Record<string, string>>({});
  readonly minDate = todayLocal();
  readonly requesterLabel = () => requesterTypeLabel(this.auth.user()?.requesterType);
  readonly form = new FormGroup(
    {
      eventTitle: new FormControl<string | null>(null, [Validators.maxLength(255)]),
      eventDescription: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(2000)],
      }),
      requestedDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      requestedRoomType: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: reservationTimeValidator },
  );
  constructor() {
    this.roomsApi.types().subscribe({
      next: (types) => this.roomTypes.set(uniqueRoomTypes(types)),
      error: (e) => this.apiError.set(mapApiError(e).message),
    });
    this.form.valueChanges.subscribe(() => this.serverFields.set({}));
  }
  invalid(field: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[field];
    return c.invalid && c.touched;
  }
  fieldError(field: string): string {
    return this.serverFields()[field] ?? '';
  }
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.submitting.set(true);
    this.apiError.set('');
    this.reservationsApi
      .create({
        ...value,
        startTime: this.withSeconds(value.startTime),
        endTime: this.withSeconds(value.endTime),
        eventTitle: value.eventTitle?.trim() || null,
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.toast.show('Demande de réservation envoyée.');
          void this.router.navigateByUrl('/member/reservations');
        },
        error: (e) => {
          const mapped = mapApiError(e);
          this.apiError.set(mapped.message);
          this.serverFields.set(mapped.fieldErrors);
        },
      });
  }
  back(): void {
    void this.router.navigateByUrl('/member/reservations');
  }
  private withSeconds(value: string): string {
    return value.length === 5 ? `${value}:00` : value;
  }
}

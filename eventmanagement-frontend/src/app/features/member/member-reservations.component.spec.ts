import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ReservationService } from '../../core/services/domain.services';
import { Reservation } from '../../core/models/api.models';
import { MemberReservationsComponent } from './member-pages.component';

describe('MemberReservationsComponent', () => {
  beforeAll(() => registerLocaleData(localeFr));
  it('shows pending assignment, assigned room and rejection reason without technical fields', async () => {
    const pending = reservation({
      id: 1,
      status: 'PENDING',
      roomId: null,
      roomNumber: null,
      roomType: null,
      roomLocation: null,
      rejectionReason: null,
    });
    const approved = reservation({
      id: 2,
      status: 'APPROVED',
      roomId: 3,
      roomNumber: 'C303',
      roomType: 'Salle informatique',
      roomLocation: 'Bloc C',
      rejectionReason: null,
    });
    const rejected = reservation({
      id: 3,
      status: 'REJECTED',
      rejectionReason: 'Aucune salle disponible.',
    });
    await TestBed.configureTestingModule({
      imports: [MemberReservationsComponent],
      providers: [
        provideRouter([]),
        {
          provide: ReservationService,
          useValue: { mine: () => of([pending, approved, rejected]) },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(MemberReservationsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('En attente d’attribution');
    expect(text).toContain('C303');
    expect(text).toContain('Aucune salle disponible.');
    expect(text).not.toContain('roomId');
  });
});

function reservation(overrides: Partial<Reservation>): Reservation {
  return {
    id: 1,
    eventTitle: 'Atelier',
    eventDescription: 'Description',
    requestedDate: '2026-09-15',
    startTime: '10:00:00',
    endTime: '12:00:00',
    status: 'PENDING',
    createdAt: '2026-08-06T10:00:00',
    organizerId: 1,
    organizerFullName: 'Nadia',
    organizerEmail: 'nadia@aiac.test',
    requestedRoomType: 'Salle informatique',
    roomId: null,
    roomNumber: null,
    roomType: null,
    roomLocation: null,
    roomEquipment: null,
    roomCapacity: null,
    rejectionReason: null,
    ...overrides,
  };
}

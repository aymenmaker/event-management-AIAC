import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Reservation, Room } from '../../core/models/api.models';
import { ReservationService, RoomService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { AdminReservationsComponent } from './admin-pages.component';

const reservation: Reservation = {
  id: 9,
  eventTitle: 'Simulation',
  eventDescription: 'Exercice',
  requestedDate: '2026-09-15',
  startTime: '10:00:00',
  endTime: '12:00:00',
  status: 'PENDING',
  createdAt: '2026-08-06T10:00:00',
  organizerId: 1,
  organizerFullName: 'Nadia Bennani',
  organizerEmail: 'nadia@aiac.ma',
  organizerRequesterType: 'PROFESSEUR',
  requestedRoomType: 'Salle de simulation',
  roomId: null,
  roomNumber: null,
  roomType: null,
  roomLocation: null,
  roomEquipment: null,
  roomCapacity: null,
  rejectionReason: null,
};
const room: Room = {
  id: 3,
  number: 'S303',
  type: 'Salle de simulation',
  capacity: 30,
  equipment: 'Simulateur',
  location: 'Bloc S',
  active: true,
};

describe('AdminReservationsComponent', () => {
  function create() {
    const decide = vi.fn().mockReturnValue(of({ ...reservation, status: 'APPROVED' }));
    const list = vi.fn().mockReturnValue(
      of({
        content: [reservation],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
        first: true,
        last: true,
      }),
    );
    TestBed.configureTestingModule({
      imports: [AdminReservationsComponent],
      providers: [
        { provide: ReservationService, useValue: { list, decide } },
        {
          provide: RoomService,
          useValue: {
            compatible: () => of([room]),
            availability: () => of({ occupiedSlots: [] }),
          },
        },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminReservationsComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, decide, list };
  }

  it('reads the paginated content and displays a pending professor request', () => {
    const { fixture, component, list } = create();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Simulation');
    expect(text).toContain('Nadia Bennani');
    expect(text).toContain('Professeur');
    expect(text).toContain('Salle de simulation');
    expect(text).toContain('En attente');
    expect(component.items()).toEqual([reservation]);
    expect(list).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      search: '',
      status: undefined,
      date: undefined,
      sort: 'createdAt,desc',
    });

    component.changeReservationFilter('status', 'PENDING');
    expect(list).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      search: '',
      status: 'PENDING',
      date: undefined,
      sort: 'createdAt,desc',
    });
  });

  it('approval asks only for a required room and sends no message', () => {
    const { fixture, component, decide } = create();
    component.ask(reservation, 'APPROVED');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#rejectionReason')).toBeNull();
    const submit = fixture.nativeElement.querySelector(
      '.decision-panel .btn-primary',
    ) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    component.selectRoom(room);
    component.decide();
    expect(decide).toHaveBeenCalledWith(9, { status: 'APPROVED', roomId: 3 });
  });

  it('rejection shows and requires a reason', () => {
    const { fixture, component, decide } = create();
    component.ask(reservation, 'REJECTED');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#rejectionReason')).not.toBeNull();
    const submit = fixture.nativeElement.querySelector(
      '.decision-panel .btn-danger',
    ) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    component.rejectionReason.set('Aucune salle disponible.');
    component.decide();
    expect(decide).toHaveBeenCalledWith(9, {
      status: 'REJECTED',
      rejectionReason: 'Aucune salle disponible.',
    });
  });
});

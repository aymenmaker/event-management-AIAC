import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Event } from '../../core/models/api.models';
import { EventService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { AdminEventsComponent } from './admin-pages.component';

describe('AdminEventsComponent', () => {
  it('shows the participants action for every event', () => {
    const item: Event = {
      id: 3,
      title: 'Atelier AIAC',
      description: 'Atelier',
      status: 'CONFIRMED',
      temporalStatus: 'UPCOMING',
      date: '2026-08-15',
      startTime: '10:00:00',
      endTime: '11:00:00',
      roomId: 1,
      roomNumber: 'A1',
      roomType: 'Cours',
      roomLocation: 'Bloc A',
      organizerId: 1,
      organizerFullName: 'Nadia Bennani',
      organizerEmail: 'nadia@aiac.ma',
      reservationId: 9,
      createdAt: '2026-08-01T10:00:00',
      cancelledAt: null,
      participantCount: 5,
      participantPreview: [
        { memberId: 4, fullName: 'Taha Bellar' },
        { memberId: 5, fullName: 'Sara El Amrani' },
        { memberId: 6, fullName: 'Mehdi Alaoui' },
      ],
    };
    TestBed.configureTestingModule({
      imports: [AdminEventsComponent],
      providers: [
        { provide: EventService, useValue: { history: () => of([item]) } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminEventsComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Voir les 5 inscrits');
    expect(fixture.nativeElement.textContent).toContain('TB');
    expect(fixture.nativeElement.textContent).toContain('+2');
    expect(fixture.nativeElement.textContent).toContain('Taha Bellar');
    expect(fixture.nativeElement.textContent).toContain(
      'Consultez et gérez les événements confirmés de l’Académie.',
    );
    expect(fixture.nativeElement.textContent).not.toContain('L’API expose');
  });

  it('shows a completed event in history without the cancel action', () => {
    const completed: Event = {
      id: 4,
      title: 'Ancien atelier',
      description: 'Historique',
      status: 'CONFIRMED',
      temporalStatus: 'COMPLETED',
      date: '2026-08-02',
      startTime: '14:33:00',
      endTime: '16:38:00',
      roomId: 1,
      roomNumber: 'A1',
      roomType: 'Cours',
      roomLocation: 'Bloc A',
      organizerId: 1,
      organizerFullName: 'Nadia Bennani',
      organizerEmail: 'nadia@aiac.ma',
      reservationId: 10,
      createdAt: '2026-08-01T10:00:00',
      cancelledAt: null,
    };
    TestBed.configureTestingModule({
      imports: [AdminEventsComponent],
      providers: [
        { provide: EventService, useValue: { history: () => of([completed]) } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminEventsComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Terminé');
    expect(text).toContain('Voir les inscrits');
    expect(text).not.toContain('Annuler');
  });
});

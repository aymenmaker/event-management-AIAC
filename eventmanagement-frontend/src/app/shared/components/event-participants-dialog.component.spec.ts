import { HttpErrorResponse } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Event, EventParticipantsResponse } from '../../core/models/api.models';
import { EventService } from '../../core/services/domain.services';
import { EventParticipantsDialogComponent } from './event-participants-dialog.component';

registerLocaleData(localeFr);

const selectedEvent: Event = {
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
};

describe('EventParticipantsDialogComponent', () => {
  function create(
    response: EventParticipantsResponse | HttpErrorResponse,
  ): ComponentFixture<EventParticipantsDialogComponent> {
    TestBed.configureTestingModule({
      imports: [EventParticipantsDialogComponent],
      providers: [
        {
          provide: EventService,
          useValue: {
            getParticipants: () =>
              response instanceof HttpErrorResponse ? throwError(() => response) : of(response),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(EventParticipantsDialogComponent);
    fixture.componentRef.setInput('event', selectedEvent);
    fixture.detectChanges();
    return fixture;
  }

  it('shows participants and the real count', () => {
    const fixture = create({
      eventId: 3,
      eventTitle: 'Atelier AIAC',
      organizerId: 12,
      participantCount: 2,
      participants: [
        {
          participationId: 8,
          memberId: 12,
          fullName: 'Sara El Amrani',
          email: 'sara@aiac.ma',
          requesterType: 'DIRECTEUR',
          registeredAt: '2026-08-01T14:00:00',
        },
        {
          participationId: 9,
          memberId: 13,
          fullName: 'Nadia Bennani',
          email: 'nadia@aiac.ma',
          requesterType: 'PROFESSEUR',
          registeredAt: '2026-08-01T14:05:00',
        },
      ],
    });
    expect(fixture.nativeElement.textContent).toContain('2 inscrits');
    expect(fixture.nativeElement.textContent).toContain('Sara El Amrani');
    expect(fixture.nativeElement.textContent).toContain('sara@aiac.ma');
    expect(fixture.nativeElement.textContent).toContain('Directeur');
    expect(fixture.nativeElement.textContent).toContain('Professeur');
    const rows = fixture.nativeElement.querySelectorAll('.participant');
    expect(rows[0].querySelector('.organizer-badge')?.textContent).toContain('Organisateur');
    expect(rows[1].querySelector('.organizer-badge')).toBeNull();
  });

  it('shows the empty state', () => {
    const fixture = create({
      eventId: 3,
      eventTitle: 'Atelier AIAC',
      organizerId: 1,
      participantCount: 0,
      participants: [],
    });
    expect(fixture.nativeElement.textContent).toContain(
      'Aucun participant n’est encore inscrit à cet événement',
    );
  });

  it('handles a forbidden response and offers retry', () => {
    const fixture = create(
      new HttpErrorResponse({
        status: 403,
        error: {
          timestamp: '2026-08-01T14:00:00',
          status: 403,
          error: 'Forbidden',
          code: 'EVENT_PARTICIPANTS_ACCESS_DENIED',
          message: 'Vous n’êtes pas autorisé à consulter les inscrits à cet événement',
          path: '/api/events/3/participants',
          fieldErrors: {},
        },
      }),
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Vous n’êtes pas autorisé à consulter les inscrits à cet événement',
    );
    expect(fixture.nativeElement.textContent).toContain('Réessayer');
  });
});

import { HttpErrorResponse } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Event, User } from '../../core/models/api.models';
import { EventService, ParticipationService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { MemberEventsComponent, MemberMyEventsComponent } from './member-pages.component';
import { availableEvents, canCancel, canParticipate } from './event-participation.policy';

registerLocaleData(localeFr);

const nadia: User = {
  id: 1,
  firstName: 'Nadia',
  lastName: 'Bennani',
  fullName: 'Nadia Bennani',
  email: 'nadia@aiac.ma',
  role: 'MEMBER',
  enabled: true,
};

const nadiasEvent = event(10, 1, 'Événement de Nadia');
const otherEvent = event(11, 2, 'Événement de Sara');

describe('MemberEventsComponent', () => {
  let fixture: ComponentFixture<MemberEventsComponent>;
  let participationApi: { mine: ReturnType<typeof vi.fn>; participate: ReturnType<typeof vi.fn> };
  let toast: { show: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    participationApi = { mine: vi.fn().mockReturnValue(of([])), participate: vi.fn() };
    toast = { show: vi.fn() };
    TestBed.configureTestingModule({
      imports: [MemberEventsComponent],
      providers: [
        { provide: AuthService, useValue: { user: signal(nadia) } },
        { provide: EventService, useValue: { list: () => of([nadiasEvent, otherEvent]) } },
        { provide: ParticipationService, useValue: participationApi },
        { provide: ToastService, useValue: toast },
      ],
    });
    fixture = TestBed.createComponent(MemberEventsComponent);
    fixture.detectChanges();
  });

  it('excludes the organizer event and shows Participate for another member event', () => {
    const component = fixture.componentInstance;
    expect(component.available().map((item) => item.id)).toEqual([otherEvent.id]);
    expect(component.isOrganizer(nadiasEvent)).toBe(true);
    expect(component.canParticipate(nadiasEvent)).toBe(false);
    expect(component.canParticipate(otherEvent)).toBe(true);

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain(nadiasEvent.title);
    expect(text).toContain(otherEvent.title);
    expect(text).toContain('Participer');
    expect(text).not.toContain('Taha Bellar');
    expect(fixture.nativeElement.querySelectorAll('button.btn').length).toBe(1);
  });

  it('never calls the API when the current user organizes the event', () => {
    fixture.componentInstance.join(nadiasEvent);
    expect(participationApi.participate).not.toHaveBeenCalled();
  });

  it('displays the backend organizer conflict message', () => {
    participationApi.participate.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              timestamp: '2026-08-01T12:00:00',
              status: 409,
              error: 'Conflict',
              code: 'EVENT_ORGANIZER_CANNOT_PARTICIPATE',
              message: 'Vous ne pouvez pas participer à un événement que vous organisez',
              path: '/api/participations/events/11',
              fieldErrors: {},
            },
          }),
      ),
    );

    fixture.componentInstance.join(otherEvent);

    expect(toast.show).toHaveBeenCalledWith(
      'Vous ne pouvez pas participer à un événement que vous organisez',
      'error',
    );
  });
});

describe('MemberMyEventsComponent', () => {
  it('keeps the organizer event in My organized events', () => {
    TestBed.configureTestingModule({
      imports: [MemberMyEventsComponent],
      providers: [
        { provide: AuthService, useValue: { user: signal(nadia) } },
        { provide: EventService, useValue: { history: () => of([nadiasEvent, otherEvent]) } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const myEventsFixture = TestBed.createComponent(MemberMyEventsComponent);
    myEventsFixture.detectChanges();

    expect(myEventsFixture.componentInstance.mine().map((item) => item.id)).toEqual([
      nadiasEvent.id,
    ]);
    expect(myEventsFixture.nativeElement.textContent).toContain(nadiasEvent.title);
    expect(myEventsFixture.nativeElement.textContent).not.toContain(otherEvent.title);
    expect(myEventsFixture.nativeElement.textContent).toContain('Voir les 5 inscrits');
    expect(myEventsFixture.nativeElement.textContent).toContain('Taha Bellar');
    expect(myEventsFixture.nativeElement.textContent).toContain('+2');
    expect(myEventsFixture.nativeElement.querySelectorAll('button.btn-secondary').length).toBe(1);
  });

  it('keeps a completed event in history with participants but without cancellation', () => {
    const completed = { ...nadiasEvent, temporalStatus: 'COMPLETED' as const };
    TestBed.configureTestingModule({
      imports: [MemberMyEventsComponent],
      providers: [
        { provide: AuthService, useValue: { user: signal(nadia) } },
        { provide: EventService, useValue: { history: () => of([completed]) } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const historyFixture = TestBed.createComponent(MemberMyEventsComponent);
    historyFixture.detectChanges();

    const text = historyFixture.nativeElement.textContent as string;
    expect(text).toContain('Terminé');
    expect(text).toContain('Voir les 5 inscrits');
    expect(text).not.toContain('Annuler l’événement');
  });
});

describe('event participation policy', () => {
  it('excludes completed events and closes their actions', () => {
    const completed = { ...otherEvent, temporalStatus: 'COMPLETED' as const };
    expect(availableEvents([completed], nadia.id)).toEqual([]);
    expect(canParticipate(completed, nadia.id, new Set(), null)).toBe(false);
    expect(canCancel(completed)).toBe(false);
  });
});

function event(id: number, organizerId: number, title: string): Event {
  return {
    id,
    title,
    description: 'Description',
    status: 'CONFIRMED',
    temporalStatus: 'UPCOMING',
    date: '2026-08-15',
    startTime: '10:00:00',
    endTime: '11:00:00',
    roomId: 3,
    roomNumber: 'A1',
    roomType: 'Cours',
    roomLocation: 'Bloc A',
    organizerId,
    organizerFullName: organizerId === 1 ? 'Nadia Bennani' : 'Sara Alaoui',
    organizerEmail: organizerId === 1 ? 'nadia@aiac.ma' : 'sara@aiac.ma',
    reservationId: id + 100,
    createdAt: '2026-08-01T10:00:00',
    cancelledAt: null,
    participantCount: 5,
    participantPreview: [
      { memberId: 20, fullName: 'Taha Bellar' },
      { memberId: 21, fullName: 'Sara El Amrani' },
      { memberId: 22, fullName: 'Mehdi Alaoui' },
    ],
  };
}

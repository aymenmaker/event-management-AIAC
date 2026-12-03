import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { ReservationService, RoomService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { ReservationFormComponent } from './reservation-form.component';

describe('ReservationFormComponent', () => {
  it('shows only room types and submits requestedRoomType without roomId', async () => {
    const create = vi.fn().mockReturnValue(of({}));
    const navigate = vi.spyOn(Router.prototype, 'navigateByUrl').mockResolvedValue(true);
    await TestBed.configureTestingModule({
      imports: [ReservationFormComponent],
      providers: [
        provideRouter([]),
        {
          provide: RoomService,
          useValue: {
            types: () =>
              of([
                { value: 'SALLE_INFORMATIQUE', label: 'Salle informatique' },
                { value: 'LABORATOIRE', label: 'Laboratoire' },
              ]),
          },
        },
        { provide: ReservationService, useValue: { create } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ReservationFormComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.form.setValue({
      eventTitle: 'Atelier',
      eventDescription: 'Description',
      requestedDate: '2026-09-15',
      startTime: '10:00',
      endTime: '12:00',
      requestedRoomType: 'SALLE_INFORMATIQUE',
    });
    component.submit();
    const request = create.mock.calls[0][0] as Record<string, unknown>;
    expect(request['requestedRoomType']).toBe('SALLE_INFORMATIQUE');
    expect(request['startTime']).toBe('10:00:00');
    expect(request).not.toHaveProperty('roomId');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Salle informatique');
    expect(text).not.toMatch(/C303|A101|B202/);
    navigate.mockRestore();
  });
});

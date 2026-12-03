import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { Room } from '../../core/models/api.models';
import { RoomService } from '../../core/services/domain.services';
import { ToastService } from '../../core/services/toast.service';
import { AdminRoomsComponent } from './admin-pages.component';

const room: Room = {
  id: 2,
  number: 'A101',
  type: 'Laboratoire',
  capacity: 40,
  equipment: 'Écran',
  location: 'Bloc A',
  active: true,
};

describe('AdminRoomsComponent CRUD', () => {
  it('filters by type, updates a room and reactivates through the existing update endpoint', () => {
    const update = vi.fn().mockReturnValue(of({ ...room, active: true }));
    const content = [
      room,
      { ...room, id: 3, number: 'B202', type: 'Salle informatique', active: false },
    ];
    TestBed.configureTestingModule({
      imports: [AdminRoomsComponent],
      providers: [
        {
          provide: RoomService,
          useValue: {
            list: () =>
              of({
                content,
                page: 0,
                size: 10,
                totalElements: 2,
                totalPages: 1,
                first: true,
                last: true,
              }),
            typeCatalog: () =>
              of([
                { value: 'LABORATOIRE', label: 'Laboratoire' },
                { value: 'SALLE_INFORMATIQUE', label: 'Salle informatique' },
              ]),
            update,
            create: vi.fn(),
            deactivate: vi.fn(),
          },
        },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminRoomsComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.typeFilter.set('Laboratoire');
    expect(component.filtered().map((item) => item.number)).toEqual(['A101']);
    component.openEdit(room);
    component.form.patchValue({ capacity: 45 });
    component.save();
    expect(update).toHaveBeenCalledWith(2, expect.objectContaining({ capacity: 45 }));
    component.reactivate({ ...room, active: false });
    expect(update).toHaveBeenLastCalledWith(2, expect.objectContaining({ active: true }));
  });

  it('synchronizes the server-side type filter and pagination with the URL', () => {
    const conference: Room = { ...room, id: 3, number: 'D101', type: 'Salle de conférence' };
    const queryParams = new BehaviorSubject(convertToParamMap({ type: 'LABORATOIRE', page: 2 }));
    const navigate = vi.fn();
    const list = vi.fn().mockImplementation((parameters) =>
      of({
        content:
          parameters.type === 'LABORATOIRE'
            ? [room]
            : parameters.type === 'SALLE_CONFERENCE'
              ? [conference]
              : [room, conference],
        page: parameters.page ?? 0,
        size: 10,
        totalElements: parameters.type ? 1 : 2,
        totalPages: parameters.type ? 1 : 2,
        first: (parameters.page ?? 0) === 0,
        last: true,
      }),
    );
    TestBed.configureTestingModule({
      imports: [AdminRoomsComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { queryParamMap: queryParams.asObservable() } },
        { provide: Router, useValue: { navigate } },
        {
          provide: RoomService,
          useValue: {
            list,
            typeCatalog: () =>
              of([
                { value: 'LABORATOIRE', label: 'Laboratoire' },
                { value: 'SALLE_CONFERENCE', label: 'Salle de conférence' },
              ]),
            update: vi.fn(),
            create: vi.fn(),
            deactivate: vi.fn(),
          },
        },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminRoomsComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const typeSelect = () =>
      fixture.nativeElement.querySelector(
        'select[aria-label="Filtrer par type"]',
      ) as HTMLSelectElement;

    expect(component.typeFilter()).toBe('LABORATOIRE');
    expect(component.page()).toBe(2);
    expect(component.rooms().map((item) => item.number)).toEqual(['A101']);
    expect(typeSelect().value).toBe('LABORATOIRE');
    expect(list).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'LABORATOIRE', page: 2 }),
    );

    queryParams.next(convertToParamMap({}));
    fixture.detectChanges();
    expect(component.typeFilter()).toBe('all');
    expect(component.page()).toBe(0);
    expect(component.rooms().map((item) => item.number)).toEqual(['A101', 'D101']);
    expect(typeSelect().value).toBe('all');
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ type: undefined, page: 0 }));

    component.page.set(4);
    component.changeRoomFilter('type', 'SALLE_CONFERENCE');
    expect(component.page()).toBe(0);
    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: expect.objectContaining({ type: 'SALLE_CONFERENCE', page: 0 }),
        queryParamsHandling: 'merge',
      }),
    );
  });
});

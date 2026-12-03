import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Room, RoomUpsertRequest } from '../models/api.models';
import { RoomService } from './domain.services';

const room: Room = {
  id: 1,
  number: 'D101',
  type: 'Salle de conférence',
  capacity: 40,
  equipment: 'Écran',
  location: 'Bloc D',
  active: true,
};
const body: RoomUpsertRequest = {
  number: room.number,
  type: 'SALLE_CONFERENCE',
  capacity: room.capacity,
  equipment: room.equipment,
  location: room.location,
  active: true,
};

describe('RoomService menu cache', () => {
  it('loads active rooms once and refreshes the shared menu after mutations', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(RoomService);
    const http = TestBed.inject(HttpTestingController);
    const emissions: Room[][] = [];
    service.menuRooms().subscribe((rooms) => emissions.push(rooms));
    http.expectOne(`${environment.apiUrl}/rooms/menu`).flush([room]);

    service.menuRooms().subscribe();
    http.expectNone(`${environment.apiUrl}/rooms/menu`);

    const created = { ...room, id: 2, number: 'D102' };
    service.create({ ...body, number: 'D102' }).subscribe();
    http.expectOne(`${environment.apiUrl}/rooms`).flush(created);
    http.expectOne(`${environment.apiUrl}/rooms/menu`).flush([room, created]);

    service.deactivate(created.id).subscribe();
    http.expectOne(`${environment.apiUrl}/rooms/${created.id}`).flush(null);
    http.expectOne(`${environment.apiUrl}/rooms/menu`).flush([room]);

    expect(emissions.map((items) => items.map((item) => item.number))).toEqual([
      ['D101'],
      ['D101', 'D102'],
      ['D101'],
    ]);
    http.verify();
  });
});

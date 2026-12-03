import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Room, User } from '../models/api.models';
import { RoomService } from '../services/domain.services';
import { AppShellComponent } from './app-shell.component';

const admin: User = {
  id: 1,
  firstName: 'Youssef',
  lastName: 'Alami',
  fullName: 'Youssef Alami',
  email: 'admin@aiac.ma',
  role: 'ADMIN',
  requesterType: null,
  enabled: true,
};
const rooms: Room[] = [
  ...Array.from({ length: 7 }, (_, index) => ({
    id: index + 1,
    number: `D10${index + 1}`,
    type: 'Salle de conférence',
    capacity: 40,
    equipment: null,
    location: 'Bloc D',
    active: true,
  })),
  {
    id: 20,
    number: 'A101',
    type: 'Laboratoire',
    capacity: 24,
    equipment: 'Microscopes',
    location: 'Bloc A',
    active: true,
  },
];

@Component({ template: '' })
class EmptyRoomsPage {}

describe('AppShellComponent room menu', () => {
  it('keeps the main Rooms link navigable while hover and the chevron control the flyout', async () => {
    const menuRooms = new BehaviorSubject<Room[]>(rooms);
    TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([{ path: 'admin/rooms', component: EmptyRoomsPage }]),
        {
          provide: AuthService,
          useValue: {
            user: signal(admin),
            hasRole: (role: string) => role === 'ADMIN',
            logout: vi.fn(),
          },
        },
        {
          provide: RoomService,
          useValue: {
            typeCatalog: () =>
              of([
                { value: 'SALLE_CONFERENCE', label: 'Salle de conférence' },
                { value: 'LABORATOIRE', label: 'Laboratoire' },
              ]),
            menuRooms: () => menuRooms.asObservable(),
          },
        },
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/admin/rooms?type=LABORATOIRE&page=3');
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const nav = fixture.nativeElement.querySelector('.rooms-nav') as HTMLElement;

    nav.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(component.roomSubmenuOpen()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('D101');
    expect(fixture.nativeElement.textContent).toContain('A101');
    expect(fixture.nativeElement.textContent).toContain('+ 2 autres');
    expect(
      (fixture.nativeElement.querySelector('.room-number-link') as HTMLAnchorElement).getAttribute(
        'href',
      ),
    ).toContain('room=D101');
    expect(
      (fixture.nativeElement.querySelector('.room-type-link') as HTMLAnchorElement).getAttribute(
        'href',
      ),
    ).toContain('type=SALLE_CONFERENCE');
    expect(
      (fixture.nativeElement.querySelector('.room-type-link') as HTMLAnchorElement).getAttribute(
        'href',
      ),
    ).toContain('page=0');
    expect(
      (fixture.nativeElement.querySelector('.rooms-submenu > a') as HTMLAnchorElement).getAttribute(
        'href',
      ),
    ).toBe('/admin/rooms');

    nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(component.roomSubmenuOpen()).toBe(false);
    (fixture.nativeElement.querySelector('.rooms-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.roomSubmenuOpen()).toBe(true);

    menuRooms.next([...rooms, { ...rooms[7], id: 21, number: 'A103' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('A103');

    (fixture.nativeElement.querySelector('.rooms-main-link') as HTMLAnchorElement).click();
    await fixture.whenStable();
    expect(router.url).toBe('/admin/rooms');
    expect(component.roomSubmenuOpen()).toBe(false);
  });
});

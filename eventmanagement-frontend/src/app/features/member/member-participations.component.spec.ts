import { TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { of } from 'rxjs';
import { ParticipationService } from '../../core/services/domain.services';
import { MemberParticipationsComponent } from './member-pages.component';

describe('MemberParticipationsComponent', () => {
  beforeAll(() => registerLocaleData(localeFr));
  it('does not display the technical identifier column', async () => {
    await TestBed.configureTestingModule({
      imports: [MemberParticipationsComponent],
      providers: [
        {
          provide: ParticipationService,
          useValue: {
            mine: () =>
              of([
                {
                  id: 1,
                  eventId: 2,
                  eventTitle: 'Atelier',
                  memberId: 3,
                  memberFullName: 'Nadia',
                  memberEmail: 'n@aiac.ma',
                  createdAt: '2026-08-01T10:00:00',
                },
              ]),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(MemberParticipationsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Identifiant');
    expect(text).not.toContain('#2');
    expect(text).toContain('Atelier');
  });
});

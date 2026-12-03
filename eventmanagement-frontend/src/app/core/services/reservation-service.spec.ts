import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReservationService } from './domain.services';

describe('ReservationService contracts', () => {
  let service: ReservationService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReservationService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('sends roomId for approval', () => {
    service.decide(9, { status: 'APPROVED', roomId: 3 }).subscribe();
    const request = http.expectOne((item) => item.url.endsWith('/reservations/9/decision'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      status: 'APPROVED',
      roomId: 3,
    });
    request.flush({});
  });

  it('rejects without sending roomId', () => {
    service.decide(9, { status: 'REJECTED', rejectionReason: 'Indisponible.' }).subscribe();
    const request = http.expectOne((item) => item.url.endsWith('/reservations/9/decision'));
    expect(request.request.body).toEqual({ status: 'REJECTED', rejectionReason: 'Indisponible.' });
    expect(request.request.body).not.toHaveProperty('roomId');
    request.flush({});
  });

  it('requests the real paginated admin endpoint with newest reservations first', () => {
    service
      .list({ page: 0, size: 10, status: 'PENDING', sort: 'createdAt,desc' })
      .subscribe((response) => {
        expect(response.content).toEqual([]);
      });
    const request = http.expectOne((item) => item.url.endsWith('/reservations'));
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('10');
    expect(request.request.params.get('status')).toBe('PENDING');
    expect(request.request.params.get('sort')).toBe('createdAt,desc');
    request.flush({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
  });
});

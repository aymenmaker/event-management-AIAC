import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject, map, shareReplay, startWith, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ROUTES } from '../api/api-routes';
import {
  CreateReservationRequest,
  DashboardSummary,
  Event,
  EventParticipantsResponse,
  Participation,
  Reservation,
  ReservationDecisionRequest,
  PageParameters,
  PageResponse,
  Room,
  RoomCalendarItem,
  RoomUsage,
  RoomTypeOption,
  RoomAvailability,
  RoomUpsertRequest,
  User,
  UserFunctionFilter,
  AdminUserCreateRequest,
  AdminUserUpdateRequest,
} from '../models/api.models';

abstract class DomainService {
  protected readonly http = inject(HttpClient);
  protected url(path: string): string {
    return `${environment.apiUrl}${path}`;
  }
  protected pageParams(parameters: PageParameters = {}): HttpParams {
    let params = new HttpParams()
      .set('page', parameters.page ?? 0)
      .set('size', parameters.size ?? 10);
    if (parameters.sort) params = params.set('sort', parameters.sort);
    if (parameters.search?.trim()) params = params.set('search', parameters.search.trim());
    return params;
  }
}
@Injectable({ providedIn: 'root' })
export class AdminUserService extends DomainService {
  list(
    parameters: PageParameters & { function?: UserFunctionFilter; enabled?: boolean } = {},
  ): Observable<PageResponse<User>> {
    let params = this.pageParams(parameters);
    if (parameters.function) params = params.set('function', parameters.function);
    if (parameters.enabled !== undefined) params = params.set('enabled', parameters.enabled);
    return this.http.get<PageResponse<User>>(this.url(API_ROUTES.adminUsers.root), { params });
  }
  create(body: AdminUserCreateRequest): Observable<User> {
    return this.http.post<User>(this.url(API_ROUTES.adminUsers.root), body);
  }
  update(id: number, body: AdminUserUpdateRequest): Observable<User> {
    return this.http.put<User>(this.url(API_ROUTES.adminUsers.byId(id)), body);
  }
  changeStatus(id: number, enabled: boolean): Observable<User> {
    return this.http.patch<User>(this.url(API_ROUTES.adminUsers.status(id)), { enabled });
  }
}
@Injectable({ providedIn: 'root' })
export class RoomService extends DomainService {
  private readonly menuRefresh = new Subject<void>();
  private readonly menuRoomsRequest = this.menuRefresh.pipe(
    startWith(undefined),
    switchMap(() => this.http.get<Room[]>(this.url(API_ROUTES.rooms.menu))),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  list(
    parameters: PageParameters & { type?: string; active?: boolean } = {},
  ): Observable<PageResponse<Room>> {
    let params = this.pageParams(parameters);
    if (parameters.type) params = params.set('type', parameters.type);
    if (parameters.active !== undefined) params = params.set('active', parameters.active);
    return this.http.get<PageResponse<Room>>(this.url(API_ROUTES.rooms.root), { params });
  }
  types(): Observable<RoomTypeOption[]> {
    return this.http.get<RoomTypeOption[]>(this.url(API_ROUTES.rooms.types));
  }
  typeCatalog(): Observable<RoomTypeOption[]> {
    return this.http.get<RoomTypeOption[]>(this.url(API_ROUTES.rooms.typeCatalog));
  }
  menuRooms(): Observable<Room[]> {
    return this.menuRoomsRequest;
  }
  compatible(type: string): Observable<Room[]> {
    return this.list({ type, active: true, size: 100, sort: 'number,asc' }).pipe(
      map((page) => page.content),
    );
  }
  get(id: number): Observable<Room> {
    return this.http.get<Room>(this.url(API_ROUTES.rooms.byId(id)));
  }
  availability(id: number, date: string): Observable<RoomAvailability> {
    return this.http.get<RoomAvailability>(this.url(API_ROUTES.rooms.availability(id)), {
      params: new HttpParams().set('date', date),
    });
  }
  create(body: RoomUpsertRequest): Observable<Room> {
    return this.http
      .post<Room>(this.url(API_ROUTES.rooms.root), body)
      .pipe(tap(() => this.refreshMenuRooms()));
  }
  update(id: number, body: RoomUpsertRequest): Observable<Room> {
    return this.http
      .put<Room>(this.url(API_ROUTES.rooms.byId(id)), body)
      .pipe(tap(() => this.refreshMenuRooms()));
  }
  deactivate(id: number): Observable<void> {
    return this.http
      .delete<void>(this.url(API_ROUTES.rooms.byId(id)))
      .pipe(tap(() => this.refreshMenuRooms()));
  }
  private refreshMenuRooms(): void {
    this.menuRefresh.next();
  }
}
@Injectable({ providedIn: 'root' })
export class ReservationService extends DomainService {
  create(body: CreateReservationRequest): Observable<Reservation> {
    return this.http.post<Reservation>(this.url(API_ROUTES.reservations.root), body);
  }
  mine(parameters: PageParameters = {}): Observable<PageResponse<Reservation>> {
    return this.http.get<PageResponse<Reservation>>(this.url(API_ROUTES.reservations.mine), {
      params: this.pageParams(parameters),
    });
  }
  list(
    parameters: PageParameters & { status?: Reservation['status']; date?: string } = {},
  ): Observable<PageResponse<Reservation>> {
    let params = this.pageParams(parameters);
    if (parameters.status) params = params.set('status', parameters.status);
    if (parameters.date) params = params.set('date', parameters.date);
    return this.http.get<PageResponse<Reservation>>(this.url(API_ROUTES.reservations.root), {
      params,
    });
  }
  get(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(this.url(API_ROUTES.reservations.byId(id)));
  }
  decide(id: number, body: ReservationDecisionRequest): Observable<Reservation> {
    return this.http.put<Reservation>(this.url(API_ROUTES.reservations.decision(id)), body);
  }
}
@Injectable({ providedIn: 'root' })
export class EventService extends DomainService {
  list(parameters: PageParameters = {}): Observable<PageResponse<Event>> {
    return this.http.get<PageResponse<Event>>(this.url(API_ROUTES.events.root), {
      params: this.pageParams(parameters),
    });
  }
  history(
    parameters: PageParameters & { status?: string; mine?: boolean } = {},
  ): Observable<PageResponse<Event>> {
    let params = this.pageParams(parameters);
    if (parameters.status) params = params.set('status', parameters.status);
    if (parameters.mine) params = params.set('mine', true);
    return this.http.get<PageResponse<Event>>(this.url(API_ROUTES.events.history), { params });
  }
  get(id: number): Observable<Event> {
    return this.http.get<Event>(this.url(API_ROUTES.events.byId(id)));
  }
  cancel(id: number): Observable<Event> {
    return this.http.put<Event>(this.url(API_ROUTES.events.cancel(id)), {});
  }
  getParticipants(id: number): Observable<EventParticipantsResponse> {
    return this.http.get<EventParticipantsResponse>(this.url(API_ROUTES.events.participants(id)));
  }
}
@Injectable({ providedIn: 'root' })
export class ParticipationService extends DomainService {
  participate(eventId: number): Observable<Participation> {
    return this.http.post<Participation>(this.url(API_ROUTES.participations.event(eventId)), {});
  }
  mine(parameters: PageParameters = {}): Observable<PageResponse<Participation>> {
    return this.http.get<PageResponse<Participation>>(this.url(API_ROUTES.participations.mine), {
      params: this.pageParams(parameters),
    });
  }
  list(parameters: PageParameters = {}): Observable<PageResponse<Participation>> {
    return this.http.get<PageResponse<Participation>>(this.url(API_ROUTES.participations.root), {
      params: this.pageParams(parameters),
    });
  }
}

@Injectable({ providedIn: 'root' })
export class DashboardService extends DomainService {
  summary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(this.url(API_ROUTES.dashboard.summary));
  }
  calendar(
    from: string,
    to: string,
    roomType?: string,
    roomId?: number,
  ): Observable<RoomCalendarItem[]> {
    let params = new HttpParams().set('from', from).set('to', to);
    if (roomType) params = params.set('roomType', roomType);
    if (roomId) params = params.set('roomId', roomId);
    return this.http.get<RoomCalendarItem[]>(this.url(API_ROUTES.dashboard.calendar), { params });
  }
  roomUsage(period: string, from?: string, to?: string): Observable<RoomUsage[]> {
    let params = new HttpParams().set('period', period);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<RoomUsage[]>(this.url(API_ROUTES.dashboard.roomUsage), { params });
  }
}

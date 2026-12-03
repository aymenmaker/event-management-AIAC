export type Role = 'ADMIN' | 'MEMBER';
export const REQUESTER_TYPES = [
  'ETUDIANT',
  'PROFESSEUR',
  'DIRECTEUR',
  'PERSONNEL_ADMINISTRATIF',
  'RESPONSABLE_DEPARTEMENT',
  'RESPONSABLE_FILIERE',
] as const;
export type RequesterType = (typeof REQUESTER_TYPES)[number];
export type ReservationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type EventStatus = 'CONFIRMED' | 'CANCELLED';
export type EventTemporalStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: Role;
  requesterType?: RequesterType | null;
  enabled: boolean;
}
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}
export interface PageParameters {
  page?: number;
  size?: number;
  sort?: string;
  search?: string;
}
export type UserFunctionFilter = 'ADMIN' | RequesterType;
export interface AdminUserCreateRequest {
  firstName: string;
  lastName: string;
  email: string;
  requesterType: RequesterType;
  password: string;
  enabled: boolean;
}
export interface AdminUserUpdateRequest {
  firstName: string;
  lastName: string;
  email: string;
  requesterType: RequesterType | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface AuthResponse {
  user: User;
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
}
export interface Room {
  id: number;
  number: string;
  type: string;
  capacity: number;
  equipment: string | null;
  location: string;
  active: boolean;
}
export interface RoomTypeOption {
  value: string;
  label: string;
}
export interface RoomUpsertRequest {
  number: string;
  type: string;
  capacity: number;
  equipment: string | null;
  location: string;
  active: boolean;
}
export type CreateRoomRequest = RoomUpsertRequest;
export type UpdateRoomRequest = RoomUpsertRequest;
export interface OccupiedSlot {
  startTime: string;
  endTime: string;
  source: string;
  sourceId: number;
  title: string;
}
export interface RoomAvailability {
  roomId: number;
  roomNumber: string;
  date: string;
  occupiedSlots: OccupiedSlot[];
}
export interface Reservation {
  id: number;
  eventTitle: string;
  eventDescription: string;
  requestedDate: string;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
  createdAt: string;
  organizerId: number;
  organizerFullName: string;
  organizerEmail: string;
  organizerRequesterType?: RequesterType | null;
  requestedRoomType: string;
  roomId: number | null;
  roomNumber: string | null;
  roomType: string | null;
  roomLocation: string | null;
  roomEquipment: string | null;
  roomCapacity: number | null;
  rejectionReason: string | null;
}
export interface CreateReservationRequest {
  eventTitle: string | null;
  eventDescription: string;
  requestedDate: string;
  startTime: string;
  endTime: string;
  requestedRoomType: string;
}
export interface ReservationDecisionRequest {
  status: Extract<ReservationStatus, 'APPROVED' | 'REJECTED'>;
  roomId?: number;
  rejectionReason?: string | null;
}
export interface Event {
  id: number;
  title: string;
  description: string;
  status: EventStatus;
  temporalStatus: EventTemporalStatus;
  date: string;
  startTime: string;
  endTime: string;
  roomId: number;
  roomNumber: string;
  roomType: string;
  roomLocation: string;
  organizerId: number;
  organizerFullName: string;
  organizerEmail: string;
  organizerRequesterType?: RequesterType | null;
  reservationId: number;
  createdAt: string;
  cancelledAt: string | null;
  participantCount?: number;
  participantPreview?: ParticipantPreview[] | null;
}
export interface ParticipantPreview {
  memberId: number;
  fullName: string;
}
export interface Participation {
  id: number;
  eventId: number;
  eventTitle: string;
  memberId: number;
  memberFullName: string;
  memberEmail: string;
  memberRequesterType?: RequesterType | null;
  createdAt: string;
}
export interface EventParticipant {
  participationId: number;
  memberId: number;
  fullName: string;
  email: string;
  requesterType?: RequesterType | null;
  registeredAt: string;
}
export interface EventParticipantsResponse {
  eventId: number;
  eventTitle: string;
  organizerId: number;
  participantCount: number;
  participants: EventParticipant[];
}
export type FieldErrors = Record<string, string>;
export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  fieldErrors: FieldErrors;
}

export interface DashboardSummary {
  pendingReservations: number;
  upcomingEvents: number;
  activeRooms: number;
  participations: number;
  activeUsers: number;
}
export interface RoomCalendarItem {
  eventId: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  roomId: number;
  roomNumber: string;
  roomType: string;
  roomLocation: string;
  organizerName: string;
  organizerRequesterType: RequesterType | null;
  status: EventStatus;
  participantCount: number;
}
export interface RoomUsage {
  roomId: number;
  roomNumber: string;
  roomType: string;
  usageCount: number;
}

export const REQUESTER_TYPE_LABELS: Readonly<Record<RequesterType, string>> = {
  ETUDIANT: 'Étudiant',
  PROFESSEUR: 'Professeur',
  DIRECTEUR: 'Directeur',
  PERSONNEL_ADMINISTRATIF: 'Personnel administratif',
  RESPONSABLE_DEPARTEMENT: 'Responsable de département',
  RESPONSABLE_FILIERE: 'Responsable de filière',
};

export const REQUESTER_TYPE_OPTIONS = REQUESTER_TYPES.map((value) => ({
  value,
  label: REQUESTER_TYPE_LABELS[value],
}));

export const USER_FUNCTION_FILTER_OPTIONS: ReadonlyArray<{
  value: UserFunctionFilter;
  label: string;
}> = [{ value: 'ADMIN', label: 'Administrateur' }, ...REQUESTER_TYPE_OPTIONS];

export function isRequesterType(value: unknown): value is RequesterType {
  return typeof value === 'string' && REQUESTER_TYPES.some((type) => type === value);
}

export function requesterTypeLabel(type: RequesterType | null | undefined): string {
  return type ? REQUESTER_TYPE_LABELS[type] : 'Utilisateur AIAC';
}

/** Libellé d'affichage centralisé : le rôle technique MEMBER n'est jamais présenté. */
export function userRoleLabel(
  user: Pick<User, 'role' | 'requesterType'> | null | undefined,
): string {
  return user?.role === 'ADMIN' ? 'Administrateur' : requesterTypeLabel(user?.requesterType);
}

import { Event } from '../../core/models/api.models';

export function isOrganizer(event: Event, currentUserId: number | null | undefined): boolean {
  return currentUserId != null && event.organizerId === currentUserId;
}

export function availableEvents(
  events: Event[],
  currentUserId: number | null | undefined,
): Event[] {
  return events.filter(
    (event) =>
      event.status === 'CONFIRMED' &&
      event.temporalStatus === 'UPCOMING' &&
      !isOrganizer(event, currentUserId),
  );
}

export function organizedEvents(
  events: Event[],
  currentUserId: number | null | undefined,
): Event[] {
  return events.filter((event) => isOrganizer(event, currentUserId));
}

export function canParticipate(
  event: Event,
  currentUserId: number | null | undefined,
  joinedEventIds: ReadonlySet<number>,
  busyEventId: number | null,
): boolean {
  return (
    event.status === 'CONFIRMED' &&
    event.temporalStatus === 'UPCOMING' &&
    !isOrganizer(event, currentUserId) &&
    !joinedEventIds.has(event.id) &&
    busyEventId === null
  );
}

export function canCancel(event: Event): boolean {
  return event.status === 'CONFIRMED' && event.temporalStatus === 'UPCOMING';
}

export function eventDisplayStatus(event: Event): string {
  return event.status === 'CANCELLED' ? 'CANCELLED' : event.temporalStatus;
}

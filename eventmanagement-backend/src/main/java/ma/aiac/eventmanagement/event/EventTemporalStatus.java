package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.reservation.ReservationRequest;

import java.time.Clock;
import java.time.LocalDateTime;

public enum EventTemporalStatus {
    UPCOMING,
    ONGOING,
    COMPLETED;

    public static EventTemporalStatus of(Event event, Clock clock) {
        ReservationRequest reservation = event.getReservationRequest();
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime start = LocalDateTime.of(reservation.getRequestedDate(), reservation.getStartTime());
        LocalDateTime end = LocalDateTime.of(reservation.getRequestedDate(), reservation.getEndTime());
        if (now.isBefore(start)) return UPCOMING;
        if (now.isBefore(end)) return ONGOING;
        return COMPLETED;
    }
}

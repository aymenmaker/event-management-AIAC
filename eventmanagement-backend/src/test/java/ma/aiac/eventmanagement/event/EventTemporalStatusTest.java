package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertEquals;

class EventTemporalStatusTest {
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 8, 6, 10, 0);
    private static final Clock CLOCK = Clock.fixed(
            NOW.atZone(ZoneId.systemDefault()).toInstant(), ZoneId.systemDefault());

    @Test void futureEventIsUpcoming() {
        assertEquals(EventTemporalStatus.UPCOMING,
                EventTemporalStatus.of(event(NOW.toLocalDate(), LocalTime.of(11, 0), LocalTime.NOON), CLOCK));
    }

    @Test void startedEventIsOngoing() {
        assertEquals(EventTemporalStatus.ONGOING,
                EventTemporalStatus.of(event(NOW.toLocalDate(), LocalTime.of(9, 0), LocalTime.of(11, 0)), CLOCK));
    }

    @Test void eventEndingExactlyNowIsCompleted() {
        assertEquals(EventTemporalStatus.COMPLETED,
                EventTemporalStatus.of(event(NOW.toLocalDate(), LocalTime.of(9, 0), NOW.toLocalTime()), CLOCK));
    }

    @Test void eventFromPreviousDayIsCompleted() {
        assertEquals(EventTemporalStatus.COMPLETED,
                EventTemporalStatus.of(event(NOW.toLocalDate().minusDays(1), LocalTime.of(23, 0), LocalTime.of(23, 59)), CLOCK));
    }

    private Event event(LocalDate date, LocalTime start, LocalTime end) {
        User organizer = new User("Ada", "Lovelace", "ada@aiac.ma", "encoded", Role.MEMBER, true);
        Room room = new Room("A1", "Cours", 20, null, "Bloc A", true);
        return new Event("Atelier", "Atelier", new ReservationRequest(
                "Atelier", "Atelier", date, start, end, organizer, room));
    }
}

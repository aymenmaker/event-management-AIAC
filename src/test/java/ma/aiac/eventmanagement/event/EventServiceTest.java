package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 7, 29, 10, 0);

    @Mock
    private EventRepository eventRepository;

    @Mock
    private NotificationService notificationService;

    private Event event;
    private EventService eventService;

    @BeforeEach
    void setUp() {
        User organizer = new User(
                "Ada",
                "Lovelace",
                "ada@aiac.ma",
                "encoded",
                Role.MEMBER,
                true
        );
        ReflectionTestUtils.setField(organizer, "id", 1L);

        Room room = new Room("A1", "Cours", 20, "Écran", "Bloc A", true);
        ReflectionTestUtils.setField(room, "id", 2L);

        ReservationRequest reservation = new ReservationRequest(
                "Atelier",
                "Atelier",
                NOW.toLocalDate().plusDays(2),
                LocalTime.of(12, 0),
                LocalTime.of(13, 0),
                organizer,
                room
        );
        ReflectionTestUtils.setField(reservation, "id", 3L);
        reservation.approve();

        event = new Event("Atelier", "Atelier", reservation);
        ReflectionTestUtils.setField(event, "id", 4L);

        Clock clock = Clock.fixed(
                NOW.atZone(ZoneId.systemDefault()).toInstant(),
                ZoneId.systemDefault()
        );
        eventService = new EventService(eventRepository, notificationService, clock);
        when(eventRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(event));
    }

    @Test
    void organizerCanCancelMoreThan24HoursBeforeStart() {
        var response = eventService.cancel(4L, principal(Role.MEMBER, 1L));
        assertEquals(EventStatus.CANCELLED, response.status());
        assertEquals(ReservationStatus.CANCELLED, event.getReservationRequest().getStatus());
    }

    @Test
    void organizerCannotCancelInside24HourLimit() {
        ReflectionTestUtils.setField(
                event.getReservationRequest(),
                "requestedDate",
                NOW.toLocalDate().plusDays(1)
        );
        ReflectionTestUtils.setField(
                event.getReservationRequest(),
                "startTime",
                LocalTime.of(9, 0)
        );

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> eventService.cancel(4L, principal(Role.MEMBER, 1L))
        );
        assertEquals("EVENT_CANCELLATION_NOT_ALLOWED", exception.errorCode().name());
    }

    @Test
    void adminCanCancelInside24HourLimit() {
        ReflectionTestUtils.setField(
                event.getReservationRequest(),
                "requestedDate",
                NOW.toLocalDate()
        );
        ReflectionTestUtils.setField(
                event.getReservationRequest(),
                "startTime",
                LocalTime.of(11, 0)
        );

        assertEquals(
                EventStatus.CANCELLED,
                eventService.cancel(4L, principal(Role.ADMIN, 99L)).status()
        );
    }

    private AppUserPrincipal principal(Role role, Long id) {
        return new AppUserPrincipal(id, "user@aiac.ma", "encoded", role, true);
    }
}

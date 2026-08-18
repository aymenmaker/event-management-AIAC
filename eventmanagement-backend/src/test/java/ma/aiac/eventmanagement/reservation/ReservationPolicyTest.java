package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.reservation.dto.ReservationCreateRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ReservationPolicyTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 7, 29, 10, 0);
    private ReservationPolicy policy;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(
                NOW.atZone(ZoneId.systemDefault()).toInstant(),
                ZoneId.systemDefault()
        );
        policy = new ReservationPolicy(clock);
    }

    @Test
    void acceptsFutureReservation() {
        assertDoesNotThrow(() -> policy.validateCreation(request(
                NOW.toLocalDate().plusDays(1),
                LocalTime.of(10, 0),
                LocalTime.of(12, 0)
        )));
    }

    @Test
    void rejectsEndBeforeStart() {
        BusinessException exception = assertThrows(BusinessException.class, () ->
                policy.validateCreation(request(
                        NOW.toLocalDate().plusDays(1),
                        LocalTime.of(12, 0),
                        LocalTime.of(10, 0)
                ))
        );
        assertEquals("INVALID_RESERVATION_TIME", exception.errorCode().name());
    }

    @Test
    void rejectsPastStartTimeToday() {
        assertThrows(BusinessException.class, () -> policy.validateCreation(request(
                NOW.toLocalDate(),
                LocalTime.of(9, 0),
                LocalTime.of(11, 0)
        )));
    }

    @Test
    void rejectsApprovalWhenReservationStartIsPast() {
        User organizer = new User(
                "Nadia",
                "Bennani",
                "nadia@aiac.ma",
                "encoded-password",
                Role.MEMBER,
                true
        );
        Room room = new Room(
                "C303",
                "Salle informatique",
                30,
                "Projecteur",
                "Bloc C",
                true
        );
        ReservationRequest reservation = new ReservationRequest(
                "Atelier",
                "Description",
                NOW.toLocalDate(),
                LocalTime.of(9, 0),
                LocalTime.of(11, 0),
                organizer,
                room
        );

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> policy.validateApproval(reservation)
        );

        assertEquals("INVALID_RESERVATION_TIME", exception.errorCode().name());
    }

    @Test
    void usesDescriptionAsTitleWhenTitleIsBlank() {
        assertEquals("Description", policy.normalizeTitle(" ", "Description"));
    }

    private ReservationCreateRequest request(
            LocalDate date,
            LocalTime start,
            LocalTime end
    ) {
        return new ReservationCreateRequest(
                "Atelier",
                "Description",
                date,
                start,
                end,
                "Salle informatique"
        );
    }
}

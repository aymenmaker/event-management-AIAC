package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.event.EventRepository;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ParticipationServiceTest {

    @Mock
    private ParticipationRepository participationRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Test
    void duplicateParticipationIsRejected() {
        User member = member();
        Event event = confirmedEvent(member);

        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(participationRepository.existsByEventIdAndMemberId(2L, 1L)).thenReturn(true);

        ParticipationService service = new ParticipationService(
                participationRepository,
                eventRepository,
                userRepository
        );

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service.participate(2L, 1L)
        );

        assertEquals("PARTICIPATION_ALREADY_EXISTS", exception.errorCode().name());
        verify(participationRepository, never()).save(any());
    }

    private User member() {
        User user = new User("Alan", "Turing", "alan@aiac.ma", "encoded", Role.MEMBER, true);
        ReflectionTestUtils.setField(user, "id", 1L);
        return user;
    }

    private Event confirmedEvent(User organizer) {
        Room room = new Room("A1", "Cours", 20, "Écran", "Bloc A", true);
        ReflectionTestUtils.setField(room, "id", 3L);
        ReservationRequest reservation = new ReservationRequest(
                "Atelier",
                "Atelier",
                LocalDate.now().plusDays(2),
                LocalTime.of(10, 0),
                LocalTime.of(12, 0),
                organizer,
                room
        );
        Event event = new Event("Atelier", "Atelier", reservation);
        ReflectionTestUtils.setField(event, "id", 2L);
        return event;
    }
}

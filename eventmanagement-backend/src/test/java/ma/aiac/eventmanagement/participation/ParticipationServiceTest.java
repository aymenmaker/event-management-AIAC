package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.mail.MailGateway;
import ma.aiac.eventmanagement.common.mail.MailProperties;
import ma.aiac.eventmanagement.common.mail.MailTemplateService;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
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
import java.time.LocalDateTime;
import java.time.Clock;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ParticipationServiceTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 8, 6, 10, 0);
    private static final Clock CLOCK = Clock.fixed(
            NOW.atZone(ZoneId.systemDefault()).toInstant(), ZoneId.systemDefault());

    @Mock
    private ParticipationRepository participationRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationService notificationService;

    @Test
    void duplicateParticipationIsRejected() {
        User member = member();
        Event event = confirmedEvent(organizer());

        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(participationRepository.existsByEventIdAndMemberId(2L, 1L)).thenReturn(true);

        ParticipationService service = new ParticipationService(
                participationRepository,
                eventRepository,
                userRepository,
                CLOCK,
                notificationService
        );

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service.participate(2L, 1L)
        );

        assertEquals("PARTICIPATION_ALREADY_EXISTS", exception.errorCode().name());
        verify(participationRepository, never()).save(any());
        verify(notificationService, never()).participationRegistered(any(), any(), anyLong());
    }

    @Test
    void memberCanParticipateInAnotherMembersEvent() {
        User member = member();
        Event event = confirmedEvent(organizer());

        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
        when(participationRepository.existsByEventIdAndMemberId(2L, 1L)).thenReturn(false);
        when(participationRepository.save(any(Participation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(participationRepository.countByEventId(2L)).thenReturn(6L);

        ParticipationService service = service();
        service.participate(2L, 1L);

        verify(participationRepository).save(any(Participation.class));
        verify(participationRepository).countByEventId(2L);
        verify(notificationService).participationRegistered(event, member, 6L);
        var order = inOrder(participationRepository, notificationService);
        order.verify(participationRepository).save(any(Participation.class));
        order.verify(participationRepository).countByEventId(2L);
        order.verify(notificationService).participationRegistered(event, member, 6L);
    }

    @Test
    void missingEventDoesNotSaveOrNotify() {
        when(eventRepository.findDetailedById(404L)).thenReturn(Optional.empty());

        assertThrows(BusinessException.class, () -> service().participate(404L, 1L));

        verify(participationRepository, never()).save(any());
        verify(notificationService, never()).participationRegistered(any(), any(), anyLong());
    }

    @Test
    void participationIsRejectedOnceEventHasStarted() {
        Event event = confirmedEvent(organizer());
        ReflectionTestUtils.setField(event.getReservationRequest(), "requestedDate", NOW.toLocalDate());
        ReflectionTestUtils.setField(event.getReservationRequest(), "startTime", LocalTime.of(9, 0));
        ReflectionTestUtils.setField(event.getReservationRequest(), "endTime", LocalTime.of(11, 0));
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> service().participate(2L, 1L));

        assertEquals("EVENT_REGISTRATION_CLOSED", exception.errorCode().name());
        verify(participationRepository, never()).save(any());
        verify(notificationService, never()).participationRegistered(any(), any(), anyLong());
    }

    @Test
    void participationIsRejectedAfterEventEnd() {
        Event event = confirmedEvent(organizer());
        ReflectionTestUtils.setField(event.getReservationRequest(), "requestedDate", NOW.toLocalDate().minusDays(1));
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> service().participate(2L, 1L));

        assertEquals("EVENT_REGISTRATION_CLOSED", exception.errorCode().name());
        verify(participationRepository, never()).save(any());
        verify(notificationService, never()).participationRegistered(any(), any(), anyLong());
    }

    @Test
    void organizerCannotParticipateAndNoParticipationIsSaved() {
        User organizer = member();
        Event event = confirmedEvent(organizer);

        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service().participate(2L, 1L)
        );

        assertEquals("EVENT_ORGANIZER_CANNOT_PARTICIPATE", exception.errorCode().name());
        assertEquals(
                "Vous ne pouvez pas participer à un événement que vous organisez",
                exception.getMessage()
        );
        verify(participationRepository, never()).existsByEventIdAndMemberId(any(), any());
        verify(participationRepository, never()).save(any());
        verify(notificationService, never()).participationRegistered(any(), any(), anyLong());
        verify(eventRepository, atLeastOnce()).findDetailedById(2L);
    }

    @Test
    void cancelledEventDoesNotSaveOrNotify() {
        Event event = confirmedEvent(organizer());
        event.cancel(NOW);
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));

        assertThrows(BusinessException.class, () -> service().participate(2L, 1L));

        verify(participationRepository, never()).save(any());
        verify(notificationService, never()).participationRegistered(any(), any(), anyLong());
    }

    @Test
    void mailFailureNeverRollsBackSuccessfulParticipation() {
        User member = member();
        Event event = confirmedEvent(organizer());
        MailGateway failingGateway = message -> { throw new IllegalStateException("SMTP indisponible"); };
        NotificationService resilientNotifications = new NotificationService(
                failingGateway,
                new MailProperties(true, "no-reply@aiac.test", "admin@aiac.test", ""),
                new MailTemplateService()
        );
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
        when(participationRepository.existsByEventIdAndMemberId(2L, 1L)).thenReturn(false);
        when(participationRepository.save(any(Participation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(participationRepository.countByEventId(2L)).thenReturn(1L);

        assertDoesNotThrow(() -> service(resilientNotifications).participate(2L, 1L));

        verify(participationRepository).save(any(Participation.class));
    }

    @Test
    void adminCanViewParticipantsOfAnyEventAndCountMatches() {
        Event event = confirmedEvent(organizer());
        Participation participation = participation(event, member(), 7L);
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(participationRepository.findAllByEventIdOrderByCreatedAtAsc(2L))
                .thenReturn(List.of(participation));

        var response = service().findEventParticipants(2L, principal(99L, Role.ADMIN));

        assertEquals(1, response.participantCount());
        assertEquals(4L, response.organizerId());
        assertEquals(response.participants().size(), response.participantCount());
        assertEquals("Alan Turing", response.participants().getFirst().fullName());
        assertEquals("alan@aiac.ma", response.participants().getFirst().email());
    }

    @Test
    void organizerCanViewEmptyParticipantList() {
        User organizer = organizer();
        Event event = confirmedEvent(organizer);
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(participationRepository.findAllByEventIdOrderByCreatedAtAsc(2L))
                .thenReturn(List.of());

        var response = service().findEventParticipants(2L, principal(organizer.getId(), Role.MEMBER));

        assertEquals(0, response.participantCount());
        assertEquals(List.of(), response.participants());
    }

    @Test
    void participantsRemainVisibleAfterEventCompletion() {
        User organizer = organizer();
        Event event = confirmedEvent(organizer);
        ReflectionTestUtils.setField(event.getReservationRequest(), "requestedDate", NOW.toLocalDate().minusDays(1));
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));
        when(participationRepository.findAllByEventIdOrderByCreatedAtAsc(2L)).thenReturn(List.of());

        var response = service().findEventParticipants(2L, principal(organizer.getId(), Role.MEMBER));

        assertEquals(0, response.participantCount());
    }

    @Test
    void nonOrganizerMemberCannotViewParticipants() {
        Event event = confirmedEvent(organizer());
        when(eventRepository.findDetailedById(2L)).thenReturn(Optional.of(event));

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service().findEventParticipants(2L, principal(1L, Role.MEMBER))
        );

        assertEquals("EVENT_PARTICIPANTS_ACCESS_DENIED", exception.errorCode().name());
        verify(participationRepository, never()).findAllByEventIdOrderByCreatedAtAsc(any());
    }

    @Test
    void missingEventReturnsNotFound() {
        when(eventRepository.findDetailedById(404L)).thenReturn(Optional.empty());

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service().findEventParticipants(404L, principal(99L, Role.ADMIN))
        );

        assertEquals("EVENT_NOT_FOUND", exception.errorCode().name());
    }

    private ParticipationService service() {
        return service(notificationService);
    }

    private ParticipationService service(NotificationService notifications) {
        return new ParticipationService(
                participationRepository, eventRepository, userRepository, CLOCK, notifications
        );
    }

    private User member() {
        User user = new User("Alan", "Turing", "alan@aiac.ma", "encoded", Role.MEMBER, true);
        ReflectionTestUtils.setField(user, "id", 1L);
        return user;
    }

    private User organizer() {
        User user = new User("Grace", "Hopper", "grace@aiac.ma", "encoded", Role.MEMBER, true);
        ReflectionTestUtils.setField(user, "id", 4L);
        return user;
    }

    private Participation participation(Event event, User member, Long id) {
        Participation participation = new Participation(event, member);
        ReflectionTestUtils.setField(participation, "id", id);
        ReflectionTestUtils.setField(participation, "createdAt", LocalDateTime.of(2026, 8, 1, 14, 0));
        return participation;
    }

    private AppUserPrincipal principal(Long id, Role role) {
        return new AppUserPrincipal(id, "user@aiac.ma", "encoded", role, true);
    }

    private Event confirmedEvent(User organizer) {
        Room room = new Room("A1", "Cours", 20, "Écran", "Bloc A", true);
        ReflectionTestUtils.setField(room, "id", 3L);
        ReservationRequest reservation = new ReservationRequest(
                "Atelier",
                "Atelier",
                NOW.toLocalDate().plusDays(2),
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

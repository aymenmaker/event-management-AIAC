package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.participation.ParticipationRepository;
import ma.aiac.eventmanagement.participation.dto.EventParticipantPreviewRow;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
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
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 7, 29, 10, 0);

    @Mock
    private EventRepository eventRepository;

    @Mock
    private NotificationService notificationService;

    @Mock
    private ParticipationRepository participationRepository;

    @Mock
    private UserRepository userRepository;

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
        eventService = new EventService(
                eventRepository, notificationService, clock, participationRepository, userRepository
        );
    }

    @Test
    void organizerCanCancelMoreThan24HoursBeforeStart() {
        stubEventForCancellation();
        var response = eventService.cancel(4L, principal(Role.MEMBER, 1L));
        assertEquals(EventStatus.CANCELLED, response.status());
        assertEquals(ReservationStatus.CANCELLED, event.getReservationRequest().getStatus());
    }

    @Test
    void organizerCannotCancelInside24HourLimit() {
        stubEventForCancellation();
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
        stubEventForCancellation();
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

    @Test
    void completedEventCannotBeCancelledEvenByAdmin() {
        stubEventForCancellation();
        ReflectionTestUtils.setField(event.getReservationRequest(), "requestedDate", NOW.toLocalDate().minusDays(1));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> eventService.cancel(4L, principal(Role.ADMIN, 99L)));

        assertEquals("EVENT_ALREADY_COMPLETED", exception.errorCode().name());
        verify(notificationService, never()).eventCancelledByAdmin(eq(event), eq(99L), anyList());
        verify(notificationService, never()).eventCancelledByOrganizer(
                eq(event), eq(99L), anyList(), anyList(), org.mockito.ArgumentMatchers.anyLong()
        );
    }

    @Test
    void adminCancellationPassesParticipantsAndActorToNotificationService() {
        stubEventForCancellation();
        User participant = new User("Taha", "Bellar", "taha@aiac.ma", "encoded", Role.MEMBER, true);
        when(participationRepository.findDistinctMembersByEventId(4L)).thenReturn(List.of(participant));

        eventService.cancel(4L, principal(Role.ADMIN, 99L));

        verify(notificationService).eventCancelledByAdmin(eq(event), eq(99L),
                argThat(recipients -> recipients.size() == 1 && recipients.getFirst() == participant));
        verify(userRepository, never()).findAllByRoleAndEnabledTrueOrderByLastNameAscFirstNameAsc(any());
    }

    @Test
    void organizerCancellationLoadsActiveAdminsAndParticipantCount() {
        stubEventForCancellation();
        User admin = user(8L, "Youssef", "Alami", "youssef@aiac.ma", Role.ADMIN, true);
        User participant = user(9L, "Taha", "Bellar", "taha@aiac.ma", Role.MEMBER, true);
        when(userRepository.findAllByRoleAndEnabledTrueOrderByLastNameAscFirstNameAsc(Role.ADMIN))
                .thenReturn(List.of(admin));
        when(participationRepository.findDistinctMembersByEventId(4L)).thenReturn(List.of(participant));
        when(participationRepository.countDistinctMemberEmailsByEventIdExcludingMemberId(4L, 1L))
                .thenReturn(1L);

        eventService.cancel(4L, principal(Role.MEMBER, 1L));

        verify(notificationService).eventCancelledByOrganizer(
                event, 1L, List.of(admin), List.of(participant), 1L
        );
    }

    @Test
    void alreadyCancelledAndUnauthorizedCancellationsNeverNotify() {
        stubEventForCancellation();
        event.cancel(NOW.minusMinutes(1));
        assertThrows(BusinessException.class,
                () -> eventService.cancel(4L, principal(Role.ADMIN, 99L)));
        verify(notificationService, never()).eventCancelledByAdmin(any(), any(), anyList());
        verify(notificationService, never()).eventCancelledByOrganizer(
                any(), any(), anyList(), anyList(), org.mockito.ArgumentMatchers.anyLong()
        );

        User freshOrganizer = user(1L, "Ada", "Lovelace", "ada@aiac.ma", Role.MEMBER, true);
        event = confirmedEvent(freshOrganizer);
        stubEventForCancellation();
        assertThrows(BusinessException.class,
                () -> eventService.cancel(4L, principal(Role.MEMBER, 77L)));
        verifyNoNotifications();
    }

    @Test
    void availableEventsContainOnlyUpcomingConfirmedEvents() {
        Event completed = event;
        ReflectionTestUtils.setField(completed.getReservationRequest(), "requestedDate", NOW.toLocalDate().minusDays(1));
        Event future = eventAt(NOW.plusDays(1));
        when(eventRepository.findAllByStatusOrderByReservationRequestRequestedDateAscReservationRequestStartTimeAsc(
                EventStatus.CONFIRMED)).thenReturn(List.of(completed, future));
        when(participationRepository.findPreviewRowsByEventIds(List.of(5L))).thenReturn(List.of());

        var responses = eventService.findConfirmed();

        assertEquals(1, responses.size());
        assertEquals(EventTemporalStatus.UPCOMING, responses.getFirst().temporalStatus());
    }

    @Test
    void adminAndOrganizerReceiveThreeNamePreviewWhileOtherMemberOnlyReceivesCount() {
        Event future = eventAt(NOW.plusDays(1));
        when(eventRepository.findAllDetailed()).thenReturn(List.of(future));
        List<EventParticipantPreviewRow> rows = List.of(
                new EventParticipantPreviewRow(5L, 10L, "Taha Bellar"),
                new EventParticipantPreviewRow(5L, 11L, "Sara El Amrani"),
                new EventParticipantPreviewRow(5L, 12L, "Mehdi Alaoui"),
                new EventParticipantPreviewRow(5L, 13L, "Nora Idrissi")
        );
        when(participationRepository.findPreviewRowsByEventIds(List.of(5L))).thenReturn(rows);

        var adminResponse = eventService.findHistory(principal(Role.ADMIN, 99L)).getFirst();
        var organizerResponse = eventService.findHistory(principal(Role.MEMBER, 1L)).getFirst();
        var memberResponse = eventService.findHistory(principal(Role.MEMBER, 77L)).getFirst();

        assertEquals(4, adminResponse.participantCount());
        assertEquals(3, adminResponse.participantPreview().size());
        assertEquals(List.of("Taha Bellar", "Sara El Amrani", "Mehdi Alaoui"),
                organizerResponse.participantPreview().stream().map(item -> item.fullName()).toList());
        assertEquals(null, memberResponse.participantPreview());
    }

    @Test
    void eventWithoutParticipantsHasAuthorizedEmptyPreview() {
        when(eventRepository.findAllDetailed()).thenReturn(List.of(event));
        when(participationRepository.findPreviewRowsByEventIds(List.of(4L))).thenReturn(List.of());

        var response = eventService.findHistory(principal(Role.ADMIN, 99L)).getFirst();

        assertEquals(0, response.participantCount());
        assertEquals(List.of(), response.participantPreview());
    }

    private Event eventAt(LocalDateTime start) {
        User organizer = event.getReservationRequest().getOrganizer();
        Room room = event.getReservationRequest().getRoom();
        ReservationRequest reservation = new ReservationRequest("Futur", "Futur", start.toLocalDate(),
                start.toLocalTime(), start.plusHours(1).toLocalTime(), organizer, room);
        Event future = new Event("Futur", "Futur", reservation);
        ReflectionTestUtils.setField(future, "id", 5L);
        return future;
    }

    private void stubEventForCancellation() {
        when(eventRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(event));
    }

    private AppUserPrincipal principal(Role role, Long id) {
        return new AppUserPrincipal(id, "user@aiac.ma", "encoded", role, true);
    }

    private User user(Long id, String firstName, String lastName, String email, Role role, boolean enabled) {
        User user = new User(firstName, lastName, email, "encoded", role, enabled);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    private Event confirmedEvent(User organizer) {
        Room room = new Room("A1", "Cours", 20, "Écran", "Bloc A", true);
        ReservationRequest reservation = new ReservationRequest(
                "Atelier", "Atelier", NOW.toLocalDate().plusDays(2),
                LocalTime.of(12, 0), LocalTime.of(13, 0), organizer, room
        );
        reservation.approve();
        Event result = new Event("Atelier", "Atelier", reservation);
        ReflectionTestUtils.setField(result, "id", 4L);
        return result;
    }

    private void verifyNoNotifications() {
        verify(notificationService, never()).eventCancelledByAdmin(any(), any(), anyList());
        verify(notificationService, never()).eventCancelledByOrganizer(
                any(), any(), anyList(), anyList(), org.mockito.ArgumentMatchers.anyLong()
        );
    }
}

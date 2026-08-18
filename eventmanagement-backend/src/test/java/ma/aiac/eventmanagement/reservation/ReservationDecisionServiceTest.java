package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.mail.MailGateway;
import ma.aiac.eventmanagement.common.mail.MailMessage;
import ma.aiac.eventmanagement.common.mail.MailProperties;
import ma.aiac.eventmanagement.common.mail.MailTemplateService;
import ma.aiac.eventmanagement.event.EventService;
import ma.aiac.eventmanagement.reservation.dto.ReservationDecisionRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationDecisionServiceTest {
    @Mock ReservationRepository reservations;
    @Mock UserRepository users;
    @Mock RoomRepository rooms;
    @Mock ReservationPolicy policy;
    @Mock EventService events;
    @Mock NotificationService notifications;
    ReservationService service;
    ReservationRequest pending;

    @BeforeEach void setUp() {
        service = new ReservationService(reservations, users, rooms, policy, events, notifications);
        User organizer = new User("Nadia", "Bennani", "nadia@aiac.ma", "encoded", Role.MEMBER, true);
        ReflectionTestUtils.setField(organizer, "id", 1L);
        pending = new ReservationRequest("Atelier", "Description", LocalDate.now().plusDays(5),
                LocalTime.of(10, 0), LocalTime.of(12, 0), organizer, "Salle informatique");
        ReflectionTestUtils.setField(pending, "id", 10L);
        when(reservations.findByIdForUpdate(10L)).thenReturn(Optional.of(pending));
    }

    @Test void approvalRequiresRoomId() {
        BusinessException error = assertThrows(BusinessException.class,
                () -> service.decide(10L, decision(ReservationStatus.APPROVED, null, null)));
        assertEquals("ROOM_REQUIRED_FOR_APPROVAL", error.errorCode().name());
        verify(events, never()).createFromApprovedReservation(any());
    }

    @Test void approvalRejectsInactiveRoom() {
        Room room = room("C303", "Salle informatique", false);
        when(rooms.findByIdForUpdate(3L)).thenReturn(Optional.of(room));
        BusinessException error = assertThrows(BusinessException.class,
                () -> service.decide(10L, decision(ReservationStatus.APPROVED, 3L, null)));
        assertEquals("ROOM_INACTIVE", error.errorCode().name());
    }

    @Test void approvalRejectsMismatchedType() {
        when(rooms.findByIdForUpdate(3L)).thenReturn(Optional.of(room("C303", "Laboratoire", true)));
        BusinessException error = assertThrows(BusinessException.class,
                () -> service.decide(10L, decision(ReservationStatus.APPROVED, 3L, null)));
        assertEquals("ROOM_TYPE_MISMATCH", error.errorCode().name());
    }

    @Test void approvalRejectsOverlap() {
        when(rooms.findByIdForUpdate(3L)).thenReturn(Optional.of(room("C303", "Salle informatique", true)));
        when(reservations.existsApprovedConflict(3L, pending.getRequestedDate(),
                pending.getStartTime(), pending.getEndTime())).thenReturn(true);
        BusinessException error = assertThrows(BusinessException.class,
                () -> service.decide(10L, decision(ReservationStatus.APPROVED, 3L, null)));
        assertEquals("ROOM_NOT_AVAILABLE", error.errorCode().name());
    }

    @Test void compatibleFreeRoomCreatesEventWithoutAdminMessage() {
        Room room = room("C303", "Salle informatique", true);
        when(rooms.findByIdForUpdate(3L)).thenReturn(Optional.of(room));
        var response = service.decide(10L,
                decision(ReservationStatus.APPROVED, 3L, null));
        assertEquals(ReservationStatus.APPROVED, response.status());
        assertEquals("C303", response.roomNumber());
        assertNull(response.rejectionReason());
        assertNull(pending.getAdminMessage());
        verify(events).createFromApprovedReservation(pending);
        verify(notifications).reservationDecided(pending);
    }

    @Test void smtpFailureDoesNotInvalidateApprovedReservation() {
        Room room = room("C303", "Salle informatique", true);
        when(rooms.findByIdForUpdate(3L)).thenReturn(Optional.of(room));
        MailGateway failingGateway = mock(MailGateway.class);
        doThrow(new org.springframework.mail.MailSendException("SMTP indisponible"))
                .when(failingGateway).send(any(MailMessage.class));
        NotificationService resilientNotifications = new NotificationService(
                failingGateway,
                new MailProperties(true, "no-reply@aiac.ma", "admin@aiac.ma", ""),
                new MailTemplateService()
        );
        ReservationService resilientService = new ReservationService(
                reservations, users, rooms, policy, events, resilientNotifications
        );

        var response = assertDoesNotThrow(() -> resilientService.decide(
                10L,
                decision(ReservationStatus.APPROVED, 3L, null)
        ));

        assertEquals(ReservationStatus.APPROVED, response.status());
        assertEquals(ReservationStatus.APPROVED, pending.getStatus());
        verify(events).createFromApprovedReservation(pending);
    }

    @Test void rejectionNeedsNoRoomAndStoresReason() {
        var response = service.decide(10L,
                decision(ReservationStatus.REJECTED, null, "Aucune salle disponible."));
        assertEquals(ReservationStatus.REJECTED, response.status());
        assertNull(response.roomId());
        assertEquals("Aucune salle disponible.", response.rejectionReason());
        verifyNoInteractions(rooms, events);
    }

    @Test void alreadyProcessedRequestCannotBeDecidedAgain() {
        pending.reject("Refusée");
        BusinessException error = assertThrows(BusinessException.class,
                () -> service.decide(10L, decision(ReservationStatus.REJECTED, null, null)));
        assertEquals("RESERVATION_ALREADY_PROCESSED", error.errorCode().name());
    }

    @Test void rejectionRequiresReason() {
        BusinessException error = assertThrows(BusinessException.class,
                () -> service.decide(10L, decision(ReservationStatus.REJECTED, null, " ")));
        assertEquals("REJECTION_REASON_REQUIRED", error.errorCode().name());
        verifyNoInteractions(rooms, events);
    }

    private ReservationDecisionRequest decision(ReservationStatus status, Long roomId, String message) {
        return new ReservationDecisionRequest(status, roomId, message);
    }

    private Room room(String number, String type, boolean active) {
        Room room = new Room(number, type, 30, "Vidéoprojecteur", "Bloc C", active);
        ReflectionTestUtils.setField(room, "id", 3L);
        return room;
    }
}

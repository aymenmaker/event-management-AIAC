package ma.aiac.eventmanagement.common.mail;

import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NotificationServiceTest {
    MailGateway gateway;
    NotificationService service;
    ReservationRequest reservation;

    @BeforeEach void setUp() {
        gateway = mock(MailGateway.class);
        service = new NotificationService(gateway,
                new MailProperties(false, "no-reply@aiac.test", "admin@aiac.test", ""),
                new MailTemplateService());
        User organizer = new User("Nadia", "Bennani", "nadia@aiac.test", "encoded", Role.MEMBER, RequesterType.PROFESSEUR, true);
        reservation = new ReservationRequest("Atelier", "Description", LocalDate.of(2026, 9, 15),
                LocalTime.of(10, 0), LocalTime.of(12, 0), organizer, "Salle informatique");
    }

    @Test void creationEmailTargetsAdminAndContainsRequestedType() {
        service.reservationCreated(reservation);
        MailMessage message = capture();
        assertEquals("admin@aiac.test", message.to());
        assertEquals("Nouvelle demande de réservation — AIAC Events", message.subject());
        assertTrue(message.body().contains("Nadia Bennani"));
        assertTrue(message.body().contains("Fonction : Professeur"));
        assertTrue(message.body().contains("nadia@aiac.test"));
        assertTrue(message.body().contains("Atelier"));
        assertTrue(message.body().contains("Salle informatique"));
    }

    @Test void creationEmailUsesStudentBusinessFunctionAndNeverTechnicalMemberRole() {
        User student = new User("Ahmed", "Alaoui", "ahmed@aiac.test", "encoded",
                Role.MEMBER, RequesterType.ETUDIANT, true);
        reservation = new ReservationRequest("Soutenance", "Description", LocalDate.of(2026, 10, 5),
                LocalTime.of(9, 0), LocalTime.of(10, 0), student, "Salle de conférence");

        service.reservationCreated(reservation);

        MailMessage message = capture();
        assertTrue(message.body().contains("Demandeur : Ahmed Alaoui"));
        assertTrue(message.body().contains("Fonction : Étudiant"));
        assertFalse(message.body().contains("Rôle : MEMBER"));
    }

    @Test void approvalEmailIsAutomaticAndContainsAssignedRoomDetails() {
        reservation.approve(new Room("C303", "Salle informatique", 30, null, "Bloc C", true));
        service.reservationDecided(reservation);
        MailMessage message = capture();
        assertEquals("nadia@aiac.test", message.to());
        assertEquals("Votre demande de réservation a été approuvée", message.subject());
        assertTrue(message.body().contains("C303"));
        assertTrue(message.body().contains("Salle informatique"));
        assertTrue(message.body().contains("Bloc C"));
    }

    @Test void rejectionEmailContainsAdminReason() {
        reservation.reject("Aucune salle disponible.");
        service.reservationDecided(reservation);
        MailMessage message = capture();
        assertEquals("Votre demande de réservation a été refusée", message.subject());
        assertTrue(message.body().contains("2026-09-15"));
        assertTrue(message.body().contains("Salle informatique"));
        assertTrue(message.body().contains("Aucune salle disponible."));
    }

    @Test void adminCancellationTargetsOrganizerAndParticipantsWithoutDuplicateEmail() {
        Room room = new Room("C303", "Salle informatique", 30, null, "Bloc C", true);
        reservation.approve(room);
        Event event = new Event("Atelier", "Description", reservation);
        User taha = new User("Taha", "Bellar", "taha@aiac.test", "encoded", Role.MEMBER, true);
        User duplicateOrganizer = new User("Nadia", "Copie", "NADIA@aiac.test", "encoded", Role.MEMBER, true);

        service.eventCancelledByAdmin(event, 99L, List.of(taha, duplicateOrganizer));

        ArgumentCaptor<MailMessage> captor = ArgumentCaptor.forClass(MailMessage.class);
        verify(gateway, times(2)).send(captor.capture());
        List<MailMessage> messages = captor.getAllValues();
        assertEquals(List.of("nadia@aiac.test", "taha@aiac.test"),
                messages.stream().map(MailMessage::to).toList());
        assertTrue(messages.stream().allMatch(message ->
                message.subject().equals("Événement annulé — Atelier")));
        assertTrue(messages.get(1).body().contains("Bonjour Taha"));
        assertTrue(messages.get(1).body().contains("C303"));
    }

    @Test void adminCancellationExcludesCurrentAdminById() {
        reservation.approve(new Room("D101", "Conference", 100, null, "Bloc D", true));
        Event event = new Event("Atelier", "Description", reservation);
        User cancellingAdmin = user(99L, "Youssef", "Alami", "youssef@aiac.test", Role.ADMIN);

        service.eventCancelledByAdmin(event, 99L, List.of(cancellingAdmin));

        MailMessage message = capture();
        assertEquals("nadia@aiac.test", message.to());
        assertFalse(message.to().equals("youssef@aiac.test"));
    }

    @Test void organizerCancellationTargetsAdminsAndParticipantsWithoutActorOrDuplicateAddresses() {
        reservation.approve(new Room("D101", "Conference", 100, null, "Bloc D", true));
        Event event = new Event("Atelier", "Description", reservation);
        ReflectionTestUtils.setField(reservation.getOrganizer(), "id", 1L);
        User admin = user(10L, "Youssef", "Alami", "youssef@aiac.test", Role.ADMIN);
        User duplicateAdmin = user(11L, "Autre", "Admin", "YOUSSEF@aiac.test", Role.ADMIN);
        User taha = user(2L, "Taha", "Bellar", "taha@aiac.test", Role.MEMBER);
        User sara = user(3L, "Sara", "Alaoui", "sara@aiac.test", Role.MEMBER);
        User duplicateSara = user(4L, "Sara", "Copie", "SARA@aiac.test", Role.MEMBER);

        service.eventCancelledByOrganizer(
                event,
                1L,
                List.of(admin, duplicateAdmin),
                List.of(reservation.getOrganizer(), taha, sara, duplicateSara),
                2L
        );

        ArgumentCaptor<MailMessage> captor = ArgumentCaptor.forClass(MailMessage.class);
        verify(gateway, times(3)).send(captor.capture());
        List<MailMessage> messages = captor.getAllValues();
        assertEquals(List.of("youssef@aiac.test", "taha@aiac.test", "sara@aiac.test"),
                messages.stream().map(MailMessage::to).toList());
        assertTrue(messages.getFirst().body().contains("Nadia Bennani"));
        assertTrue(messages.getFirst().body().contains("2"));
        assertFalse(messages.stream().anyMatch(message -> message.to().equals("nadia@aiac.test")));
    }

    @Test void cancellationWithoutParticipantsNotifiesOnlyExpectedBusinessRecipient() {
        reservation.approve(new Room("D101", "Conference", 100, null, "Bloc D", true));
        Event event = new Event("Atelier", "Description", reservation);

        service.eventCancelledByAdmin(event, 99L, List.of());

        assertEquals("nadia@aiac.test", capture().to());
    }

    @Test void cancellationNotificationWaitsForCommitAndSmtpFailureDoesNotEscape() {
        reservation.approve(new Room("D101", "Conference", 100, null, "Bloc D", true));
        Event event = new Event("Atelier", "Description", reservation);
        doThrow(new org.springframework.mail.MailSendException("SMTP unavailable"))
                .when(gateway).send(any(MailMessage.class));
        org.springframework.transaction.support.TransactionSynchronizationManager.initSynchronization();
        try {
            service.eventCancelledByAdmin(event, 99L, List.of());
            verifyNoInteractions(gateway);

            assertDoesNotThrow(() -> org.springframework.transaction.support.TransactionSynchronizationManager
                    .getSynchronizations()
                    .forEach(org.springframework.transaction.support.TransactionSynchronization::afterCommit));
            verify(gateway).send(any(MailMessage.class));
        } finally {
            org.springframework.transaction.support.TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test void messageIsNotSentBeforeTransactionCommit() {
        org.springframework.transaction.support.TransactionSynchronizationManager.initSynchronization();
        try {
            service.reservationCreated(reservation);
            verifyNoInteractions(gateway);

            org.springframework.transaction.support.TransactionSynchronizationManager
                    .getSynchronizations()
                    .forEach(org.springframework.transaction.support.TransactionSynchronization::afterCommit);

            verify(gateway).send(any(MailMessage.class));
        } finally {
            org.springframework.transaction.support.TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test void participantNotificationIsSentToOrganizerOnlyAfterCommit() {
        reservation.approve(new Room("D101", "Salle de conférence", 100, null, "Bloc D", true));
        Event event = new Event("Atelier", "Description", reservation);
        User participant = new User("Taha", "Bellar", "taha@aiac.test", "encoded",
                Role.MEMBER, RequesterType.DIRECTEUR, true);
        org.springframework.transaction.support.TransactionSynchronizationManager.initSynchronization();
        try {
            service.participationRegistered(event, participant, 6L);
            verifyNoInteractions(gateway);

            org.springframework.transaction.support.TransactionSynchronizationManager
                    .getSynchronizations()
                    .forEach(org.springframework.transaction.support.TransactionSynchronization::afterCommit);

            MailMessage message = capture();
            assertEquals("nadia@aiac.test", message.to());
            assertEquals("Nouvelle inscription à votre événement — AIAC Events", message.subject());
            assertTrue(message.body().contains("Nombre actuel d'inscrits :\n6"));
        } finally {
            org.springframework.transaction.support.TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test void participantNotificationIsNotSentWhenTransactionRollsBack() {
        reservation.approve(new Room("D101", "Salle de conférence", 100, null, "Bloc D", true));
        Event event = new Event("Atelier", "Description", reservation);
        User participant = new User("Taha", "Bellar", "taha@aiac.test", "encoded",
                Role.MEMBER, RequesterType.DIRECTEUR, true);
        org.springframework.transaction.support.TransactionSynchronizationManager.initSynchronization();
        try {
            service.participationRegistered(event, participant, 6L);
            org.springframework.transaction.support.TransactionSynchronizationManager
                    .getSynchronizations()
                    .forEach(synchronization -> synchronization.afterCompletion(
                            org.springframework.transaction.support.TransactionSynchronization.STATUS_ROLLED_BACK));

            verifyNoInteractions(gateway);
        } finally {
            org.springframework.transaction.support.TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test void gatewayFailureNeverEscapesToBusinessOperation() {
        doThrow(new org.springframework.mail.MailSendException("SMTP indisponible"))
                .when(gateway).send(any(MailMessage.class));

        assertDoesNotThrow(() -> service.reservationCreated(reservation));
    }

    @Test void mailIsHandedToExecutorInsteadOfBlockingTheCaller() {
        List<Runnable> queued = new java.util.ArrayList<>();
        NotificationService async = new NotificationService(
                gateway,
                new MailProperties(false, "no-reply@aiac.test", "admin@aiac.test", ""),
                new MailTemplateService(),
                queued::add
        );

        async.reservationCreated(reservation);

        verifyNoInteractions(gateway);
        assertEquals(1, queued.size());
        queued.getFirst().run();
        verify(gateway).send(any(MailMessage.class));
    }

    @Test void rejectedExecutorNeverEscapesToBusinessOperation() {
        NotificationService saturated = new NotificationService(
                gateway,
                new MailProperties(false, "no-reply@aiac.test", "admin@aiac.test", ""),
                new MailTemplateService(),
                task -> { throw new java.util.concurrent.RejectedExecutionException("full"); }
        );

        assertDoesNotThrow(() -> saturated.reservationCreated(reservation));
        verifyNoInteractions(gateway);
    }

    @Test void missingAdminAddressSkipsCreationNotification() {
        NotificationService withoutAdmin = new NotificationService(
                gateway,
                new MailProperties(false, "no-reply@aiac.test", "", ""),
                new MailTemplateService()
        );

        withoutAdmin.reservationCreated(reservation);

        verifyNoInteractions(gateway);
    }

    private MailMessage capture() {
        ArgumentCaptor<MailMessage> captor = ArgumentCaptor.forClass(MailMessage.class);
        verify(gateway).send(captor.capture());
        return captor.getValue();
    }

    private User user(Long id, String firstName, String lastName, String email, Role role) {
        User user = new User(firstName, lastName, email, "encoded", role, true);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}

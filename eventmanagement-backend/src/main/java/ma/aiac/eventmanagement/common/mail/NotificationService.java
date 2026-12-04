package ma.aiac.eventmanagement.common.mail;

import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.user.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;

@Service
public class NotificationService {
    private static final Logger LOGGER = LoggerFactory.getLogger(NotificationService.class);
    private final MailGateway mailGateway;
    private final MailProperties properties;
    private final MailTemplateService templates;
    private final Executor mailExecutor;

    /** Sends synchronously on the calling thread (used by unit tests). */
    public NotificationService(
            MailGateway mailGateway,
            MailProperties properties,
            MailTemplateService templates
    ) {
        this(mailGateway, properties, templates, Runnable::run);
    }

    /**
     * Mails are handed to the application task executor once the transaction commits,
     * so a slow or unreachable SMTP server never delays the HTTP response (an event
     * cancellation can notify every participant).
     */
    @Autowired
    public NotificationService(
            MailGateway mailGateway,
            MailProperties properties,
            MailTemplateService templates,
            @Qualifier("applicationTaskExecutor") Executor mailExecutor
    ) {
        this.mailGateway = mailGateway;
        this.properties = properties;
        this.templates = templates;
        this.mailExecutor = mailExecutor;
    }

    public void reservationCreated(ReservationRequest reservation) {
        if (!properties.hasAdminAddress()) {
            LOGGER.warn("Notification de nouvelle réservation ignorée : ADMIN_EMAIL n'est pas configuré");
            return;
        }
        dispatchAfterCommit(templates.buildReservationCreatedMail(reservation, properties.adminAddress()));
    }

    public void reservationDecided(ReservationRequest reservation) {
        boolean approved = reservation.getStatus() == ReservationStatus.APPROVED;
        MailMessage message = approved
                ? templates.buildReservationApprovedMail(reservation)
                : templates.buildReservationRejectedMail(reservation);
        dispatchAfterCommit(message);
    }

    public void eventCancelledByAdmin(Event event, Long actorId, List<User> participants) {
        Map<String, MailMessage> messages = new LinkedHashMap<>();
        User organizer = event.getReservationRequest().getOrganizer();
        addMessage(messages, organizer, actorId, templates.buildAdminCancelledOrganizerMail(event));
        participants.forEach(participant -> addMessage(
                messages, participant, actorId, templates.buildCancelledParticipantMail(event, participant)
        ));
        messages.values().forEach(this::dispatchAfterCommit);
    }

    public void eventCancelledByOrganizer(
            Event event,
            Long actorId,
            List<User> activeAdministrators,
            List<User> participants,
            long participantCount
    ) {
        Map<String, MailMessage> messages = new LinkedHashMap<>();
        activeAdministrators.forEach(admin -> addMessage(
                messages, admin, actorId,
                templates.buildOrganizerCancelledAdminMail(event, admin, participantCount)
        ));
        participants.forEach(participant -> addMessage(
                messages, participant, actorId, templates.buildCancelledParticipantMail(event, participant)
        ));
        messages.values().forEach(this::dispatchAfterCommit);
    }

    public void participationRegistered(Event event, User participant, long participantCount) {
        dispatchAfterCommit(templates.buildNewParticipantMail(event, participant, participantCount));
    }

    private void addMessage(
            Map<String, MailMessage> messages,
            User recipient,
            Long actorId,
            MailMessage message
    ) {
        if (recipient.getId() != null && recipient.getId().equals(actorId)) return;
        String emailKey = recipient.getEmail().trim().toLowerCase(java.util.Locale.ROOT);
        messages.putIfAbsent(emailKey, message);
    }

    private void dispatchAfterCommit(MailMessage message) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) { sendInBackground(message); return; }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCommit() { sendInBackground(message); }
        });
    }

    private void sendInBackground(MailMessage message) {
        try { mailExecutor.execute(() -> safeSend(message)); }
        catch (RejectedExecutionException exception) {
            LOGGER.error("Notification non planifiée pour {} (sujet {}) : exécuteur indisponible",
                    message.to(), message.subject());
        }
    }

    private void safeSend(MailMessage message) {
        try { mailGateway.send(message); }
        catch (RuntimeException exception) {
            LOGGER.error("Échec d'envoi de la notification à {} pour le sujet {} ({})",
                    message.to(), message.subject(), exception.getClass().getSimpleName());
        }
    }
}

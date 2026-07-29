package ma.aiac.eventmanagement.common.mail;

import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class NotificationService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NotificationService.class);

    private final MailGateway mailGateway;
    private final MailProperties properties;

    public NotificationService(MailGateway mailGateway, MailProperties properties) {
        this.mailGateway = mailGateway;
        this.properties = properties;
    }

    public void reservationCreated(ReservationRequest reservation) {
        String body = "%s demande la salle %s le %s de %s à %s pour « %s ».".formatted(
                reservation.getOrganizer().getEmail(),
                reservation.getRoom().getNumber(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getEventTitle()
        );
        dispatchAfterCommit(new MailMessage(
                properties.admin(),
                "Nouvelle demande de réservation",
                body
        ));
    }

    public void reservationDecided(ReservationRequest reservation) {
        String decision = reservation.getStatus() == ReservationStatus.APPROVED
                ? "approuvée"
                : "refusée";
        dispatchAfterCommit(new MailMessage(
                reservation.getOrganizer().getEmail(),
                "Réservation " + decision,
                "Votre demande de réservation #%d a été %s.".formatted(reservation.getId(), decision)
        ));
    }

    public void eventCancelled(Event event) {
        dispatchAfterCommit(new MailMessage(
                properties.admin(),
                "Annulation d'un événement",
                "L'événement « %s » a été annulé.".formatted(event.getTitle())
        ));
    }

    private void dispatchAfterCommit(MailMessage message) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            safeSend(message);
            return;
        }

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                safeSend(message);
            }
        });
    }

    private void safeSend(MailMessage message) {
        try {
            mailGateway.send(message);
        } catch (RuntimeException exception) {
            LOGGER.error(
                    "La notification n'a pas pu être envoyée à {} pour le sujet {}",
                    message.to(),
                    message.subject(),
                    exception
            );
        }
    }
}

package ma.aiac.eventmanagement.common.mail;

import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRoleLabel;
import org.springframework.stereotype.Service;

@Service
public class MailTemplateService {

    public MailMessage buildReservationCreatedMail(ReservationRequest reservation, String adminAddress) {
        String body = """
                Bonjour,

                Une nouvelle demande de réservation a été créée.

                Demandeur : %s
                Fonction : %s
                Email : %s
                Événement : %s
                Type de salle demandé : %s
                Date : %s
                Horaire : %s – %s

                Connectez-vous à AIAC Events pour traiter la demande.

                Cordialement,
                AIAC Events
                """.formatted(
                reservation.getOrganizer().getFullName(),
                UserRoleLabel.of(reservation.getOrganizer()),
                reservation.getOrganizer().getEmail(),
                reservation.getEventTitle(),
                reservation.getRequestedRoomType(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime()
        );
        return new MailMessage(adminAddress, "Nouvelle demande de réservation — AIAC Events", body);
    }

    public MailMessage buildReservationApprovedMail(ReservationRequest reservation) {
        String body = """
                Bonjour %s,

                Votre demande « %s » a été approuvée.

                Date : %s
                Horaire : %s – %s

                Salle attribuée :
                %s

                Type :
                %s

                Emplacement :
                %s

                Cordialement,
                Administration AIAC Events
                """.formatted(
                reservation.getOrganizer().getFirstName(),
                reservation.getEventTitle(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getRoom().getNumber(),
                reservation.getRoom().getType(),
                reservation.getRoom().getLocation()
        );
        return new MailMessage(
                reservation.getOrganizer().getEmail(),
                "Votre demande de réservation a été approuvée",
                body
        );
    }

    public MailMessage buildReservationRejectedMail(ReservationRequest reservation) {
        String body = """
                Bonjour %s,

                Votre demande « %s » n’a pas été acceptée.

                Date : %s
                Type demandé : %s

                Motif :
                %s

                Cordialement,
                Administration AIAC Events
                """.formatted(
                reservation.getOrganizer().getFirstName(),
                reservation.getEventTitle(),
                reservation.getRequestedDate(),
                reservation.getRequestedRoomType(),
                reservation.getAdminMessage()
        );
        return new MailMessage(
                reservation.getOrganizer().getEmail(),
                "Votre demande de réservation a été refusée",
                body
        );
    }

    public MailMessage buildAdminCancelledOrganizerMail(Event event) {
        ReservationRequest reservation = event.getReservationRequest();
        User organizer = reservation.getOrganizer();
        String body = """
                Bonjour %s,

                L'événement « %s » a été annulé par l'administration.

                Date : %s
                Horaire : %s – %s
                Salle : %s

                Les participants inscrits ont également été informés.

                Cordialement,
                AIAC Events
                """.formatted(
                organizer.getFirstName(),
                event.getTitle(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getRoom().getNumber()
        );
        return new MailMessage(
                organizer.getEmail(),
                "Événement annulé — " + event.getTitle(),
                body
        );
    }

    public MailMessage buildCancelledParticipantMail(Event event, User participant) {
        ReservationRequest reservation = event.getReservationRequest();
        String body = """
                Bonjour %s,

                L'événement « %s » auquel vous étiez inscrit a été annulé.

                Date : %s
                Horaire : %s – %s
                Salle : %s

                Vous n'avez aucune action à effectuer.

                Cordialement,
                AIAC Events
                """.formatted(
                participant.getFirstName(),
                event.getTitle(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getRoom().getNumber()
        );
        return new MailMessage(
                participant.getEmail(),
                "Événement annulé — " + event.getTitle(),
                body
        );
    }

    public MailMessage buildOrganizerCancelledAdminMail(
            Event event,
            User administrator,
            long participantCount
    ) {
        ReservationRequest reservation = event.getReservationRequest();
        String body = """
                Bonjour,

                %s a annulé son événement :

                « %s »

                Date : %s
                Horaire : %s – %s
                Salle : %s

                Nombre de participants concernés :
                %d

                Les participants inscrits ont été informés.

                Cordialement,
                AIAC Events
                """.formatted(
                reservation.getOrganizer().getFullName(),
                event.getTitle(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getRoom().getNumber(),
                participantCount
        );
        return new MailMessage(
                administrator.getEmail(),
                "Annulation d'un événement — AIAC Events",
                body
        );
    }

    public MailMessage buildNewParticipantMail(Event event, User participant, long participantCount) {
        ReservationRequest reservation = event.getReservationRequest();
        User organizer = reservation.getOrganizer();
        String functionBlock = participant.getRequesterType() == null
                ? ""
                : "Fonction :\n" + UserRoleLabel.of(participant) + "\n\n";
        String body = """
                Bonjour %s,

                %s vient de s'inscrire à votre événement
                « %s ».

                Participant :
                %s

                %sDate :
                %s

                Horaire :
                %s – %s

                Salle :
                %s

                Nombre actuel d'inscrits :
                %d

                Vous pouvez consulter la liste complète des inscrits depuis AIAC Events.

                Cordialement,
                AIAC Events
                """.formatted(
                organizer.getFirstName(),
                participant.getFullName(),
                event.getTitle(),
                participant.getFullName(),
                functionBlock,
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getRoom().getNumber(),
                participantCount
        );
        return new MailMessage(
                organizer.getEmail(),
                "Nouvelle inscription à votre événement — AIAC Events",
                body
        );
    }
}

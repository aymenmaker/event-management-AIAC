package ma.aiac.eventmanagement.common.mail;

import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

class MailTemplateServiceTest {
    private final MailTemplateService templates = new MailTemplateService();

    @ParameterizedTest
    @CsvSource({
            "PROFESSEUR,Professeur",
            "DIRECTEUR,Directeur",
            "ETUDIANT,Étudiant"
    })
    void newParticipantMailContainsBusinessDetailsAndReadableFunction(
            RequesterType requesterType,
            String expectedFunction
    ) {
        Event event = event();
        User participant = new User("Taha", "Bellar", "taha@aiac.ma", "encoded",
                Role.MEMBER, requesterType, true);

        MailMessage message = templates.buildNewParticipantMail(event, participant, 6L);

        assertThat(message.to()).isEqualTo("nadia@aiac.ma");
        assertThat(message.subject()).isEqualTo("Nouvelle inscription à votre événement — AIAC Events");
        assertThat(message.body())
                .contains("Bonjour Nadia,")
                .contains("Taha Bellar")
                .contains("« Conférence aéronautique »")
                .contains("Fonction :\n" + expectedFunction)
                .contains("2026-09-15")
                .contains("10:00 – 12:00")
                .contains("D101")
                .contains("Nombre actuel d'inscrits :\n6")
                .doesNotContain("MEMBER");
    }

    @Test
    void adminCancellationOrganizerTemplateContainsAdministrationAndEventDetails() {
        MailMessage message = templates.buildAdminCancelledOrganizerMail(event());

        assertThat(message.to()).isEqualTo("nadia@aiac.ma");
        assertThat(message.subject()).contains("Conférence aéronautique");
        assertThat(message.body())
                .contains("Bonjour Nadia,")
                .contains("par l'administration")
                .contains("2026-09-15")
                .contains("10:00 – 12:00")
                .contains("D101")
                .contains("participants inscrits");
    }

    @Test
    void cancelledParticipantTemplateContainsRecipientAndEventDetails() {
        User participant = new User("Taha", "Bellar", "taha@aiac.ma", "encoded", Role.MEMBER, true);

        MailMessage message = templates.buildCancelledParticipantMail(event(), participant);

        assertThat(message.to()).isEqualTo("taha@aiac.ma");
        assertThat(message.subject()).contains("Conférence aéronautique");
        assertThat(message.body())
                .contains("Bonjour Taha,")
                .contains("auquel vous étiez inscrit")
                .contains("2026-09-15")
                .contains("10:00 – 12:00")
                .contains("D101")
                .contains("aucune action");
    }

    @Test
    void organizerCancellationAdminTemplateContainsOrganizerAndDistinctParticipantCount() {
        User administrator = new User("Youssef", "Alami", "youssef@aiac.ma", "encoded", Role.ADMIN, true);

        MailMessage message = templates.buildOrganizerCancelledAdminMail(event(), administrator, 2L);

        assertThat(message.to()).isEqualTo("youssef@aiac.ma");
        assertThat(message.subject()).isEqualTo("Annulation d'un événement — AIAC Events");
        assertThat(message.body())
                .contains("Nadia Bennani")
                .contains("Conférence aéronautique")
                .contains("2026-09-15")
                .contains("10:00 – 12:00")
                .contains("D101")
                .contains("Nombre de participants concernés :\n2");
    }

    @Test
    void legacyParticipantWithoutFunctionDoesNotProduceEmptyOrNullFunctionLine() {
        User participant = new User("Ancien", "Compte", "legacy@aiac.ma", "encoded", Role.MEMBER, true);

        MailMessage message = templates.buildNewParticipantMail(event(), participant, 1L);

        assertThat(message.body())
                .doesNotContain("Fonction :")
                .doesNotContain("null")
                .doesNotContain("Utilisateur AIAC");
    }

    private Event event() {
        User organizer = new User("Nadia", "Bennani", "nadia@aiac.ma", "encoded",
                Role.MEMBER, RequesterType.PROFESSEUR, true);
        ReservationRequest reservation = new ReservationRequest(
                "Conférence aéronautique", "Description", LocalDate.of(2026, 9, 15),
                LocalTime.of(10, 0), LocalTime.of(12, 0), organizer, "Salle de conférence"
        );
        reservation.approve(new Room("D101", "Salle de conférence", 100, null, "Bloc D", true));
        return new Event("Conférence aéronautique", "Description", reservation);
    }
}

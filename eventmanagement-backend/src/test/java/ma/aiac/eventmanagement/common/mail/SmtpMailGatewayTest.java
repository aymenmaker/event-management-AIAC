package ma.aiac.eventmanagement.common.mail;

import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(OutputCaptureExtension.class)
class SmtpMailGatewayTest {

    private static final String TEST_INBOX = "test-inbox@example.test";

    private JavaMailSender sender;
    private MailTemplateService templates;

    @BeforeEach
    void setUp() {
        sender = mock(JavaMailSender.class);
        templates = new MailTemplateService();
    }

    @Test
    void absentTestRecipientUsesBusinessRecipient() {
        gateway("").send(new MailMessage("nadia@aiac.ma", "Sujet", "Contenu"));

        SimpleMailMessage sent = captureSingle();
        assertEquals("nadia@aiac.ma", sent.getTo()[0]);
        assertEquals("no-reply@aiac.test", sent.getFrom());
        assertEquals("admin@aiac.test", sent.getReplyTo());
    }

    @Test
    void configuredTestRecipientOverridesEffectiveSmtpRecipient(CapturedOutput output) {
        gateway(TEST_INBOX).send(new MailMessage(
                "nadia@aiac.ma",
                "Votre demande de réservation a été approuvée",
                "Bonjour Nadia"
        ));

        SimpleMailMessage sent = captureSingle();
        assertEquals(TEST_INBOX, sent.getTo()[0]);
        assertTrue(output.getOut().contains("businessRecipient=nadia@aiac.ma"));
        assertTrue(output.getOut().contains("effectiveRecipient=" + TEST_INBOX));
        assertTrue(output.getOut().contains("subject=Votre demande de réservation a été approuvée"));
        assertFalse(output.getOut().contains("MAIL_PASSWORD"));
    }

    @Test
    void approvalKeepsNadiaAsBusinessRecipientAndRedirectsSmtp() {
        ReservationRequest reservation = approvedReservation();
        MailMessage businessMessage = templates.buildReservationApprovedMail(reservation);

        assertEquals("nadia@aiac.ma", businessMessage.to());
        gateway(TEST_INBOX).send(businessMessage);

        SimpleMailMessage sent = captureSingle();
        assertEquals(TEST_INBOX, sent.getTo()[0]);
        assertTrue(sent.getText().startsWith("Bonjour Nadia,"));
        assertTrue(sent.getText().contains("Atelier cybersécurité"));
        assertTrue(sent.getText().contains("2026-09-15"));
        assertTrue(sent.getText().contains("10:00 – 12:00"));
        assertTrue(sent.getText().contains("C303"));
        assertTrue(sent.getText().contains("Salle informatique"));
        assertTrue(sent.getText().contains("Bloc C"));
    }

    @Test
    void rejectionKeepsBusinessRecipientAndRedirectsSmtp() {
        ReservationRequest reservation = reservation();
        reservation.reject("Aucune salle disponible.");
        MailMessage businessMessage = templates.buildReservationRejectedMail(reservation);

        assertEquals("nadia@aiac.ma", businessMessage.to());
        gateway(TEST_INBOX).send(businessMessage);

        SimpleMailMessage sent = captureSingle();
        assertEquals(TEST_INBOX, sent.getTo()[0]);
        assertTrue(sent.getText().contains("Aucune salle disponible."));
    }

    @Test
    void cancellationRedirectsEveryBusinessRecipientToTestInbox() {
        ReservationRequest reservation = approvedReservation();
        Event event = new Event("Atelier cybersécurité", "Description", reservation);
        User participant = new User(
                "Taha", "Bellar", "taha@aiac.ma", "encoded", Role.MEMBER, true
        );
        List<MailMessage> businessMessages = List.of(
                templates.buildAdminCancelledOrganizerMail(event),
                templates.buildCancelledParticipantMail(event, participant)
        );

        assertEquals(List.of("nadia@aiac.ma", "taha@aiac.ma"),
                businessMessages.stream().map(MailMessage::to).toList());
        businessMessages.forEach(gateway(TEST_INBOX)::send);

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender, times(2)).send(captor.capture());
        assertTrue(captor.getAllValues().stream()
                .allMatch(message -> TEST_INBOX.equals(message.getTo()[0])));
    }

    @Test
    void newParticipantKeepsOrganizerAsBusinessRecipientAndUsesCentralTestRedirection() {
        ReservationRequest reservation = approvedReservation();
        Event event = new Event("Atelier cybersécurité", "Description", reservation);
        User participant = new User("Taha", "Bellar", "taha@aiac.ma", "encoded",
                Role.MEMBER, RequesterType.DIRECTEUR, true);
        MailMessage businessMessage = templates.buildNewParticipantMail(event, participant, 6L);

        assertEquals("nadia@aiac.ma", businessMessage.to());
        gateway(TEST_INBOX).send(businessMessage);

        SimpleMailMessage sent = captureSingle();
        assertEquals(TEST_INBOX, sent.getTo()[0]);
        assertTrue(sent.getText().startsWith("Bonjour Nadia,"));
        assertTrue(sent.getText().contains("Taha Bellar"));
        assertTrue(sent.getText().contains("Fonction :\nDirecteur"));
        assertTrue(sent.getText().contains("Nombre actuel d'inscrits :\n6"));
    }

    private SmtpMailGateway gateway(String testRecipient) {
        return new SmtpMailGateway(
                sender,
                new MailProperties(
                        true,
                        "no-reply@aiac.test",
                        "admin@aiac.test",
                        testRecipient
                )
        );
    }

    private ReservationRequest reservation() {
        User organizer = new User(
                "Nadia", "Bennani", "nadia@aiac.ma", "encoded", Role.MEMBER, true
        );
        return new ReservationRequest(
                "Atelier cybersécurité",
                "Description",
                LocalDate.of(2026, 9, 15),
                LocalTime.of(10, 0),
                LocalTime.of(12, 0),
                organizer,
                "Salle informatique"
        );
    }

    private ReservationRequest approvedReservation() {
        ReservationRequest reservation = reservation();
        reservation.approve(new Room(
                "C303", "Salle informatique", 30, null, "Bloc C", true
        ));
        return reservation;
    }

    private SimpleMailMessage captureSingle() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender).send(captor.capture());
        return captor.getValue();
    }
}

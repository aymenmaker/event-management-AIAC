package ma.aiac.eventmanagement.common.mail;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(OutputCaptureExtension.class)
class LoggingMailGatewayTest {

    @Test
    void simulationLogsOnlyTheProfessionalMessage(CapturedOutput output) {
        new LoggingMailGateway().send(new MailMessage(
                "nadia@aiac.ma",
                "Demande approuvée",
                "Bonjour Nadia,\nVotre demande a été approuvée."
        ));

        assertTrue(output.getOut().contains("[MAIL SIMULATION]"));
        assertTrue(output.getOut().contains("businessRecipient=nadia@aiac.ma"));
        assertTrue(output.getOut().contains("subject=Demande approuvée"));
        assertTrue(output.getOut().contains("Bonjour Nadia"));
        assertFalse(output.getOut().contains("MAIL_PASSWORD"));
        assertFalse(output.getOut().contains("JWT_SECRET"));
        assertFalse(output.getOut().contains("accessToken"));
    }
}

package ma.aiac.eventmanagement.common.mail;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;

@SpringBootTest(properties = {
        "app.mail.enabled=true",
        "spring.mail.host=localhost",
        "spring.datasource.url=jdbc:h2:mem:smtp_gateway_selection;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE"
})
class SmtpMailGatewaySelectionTest {

    @Autowired
    MailGateway mailGateway;

    @Test
    void enabledSmtpUsesRealGateway() {
        assertInstanceOf(SmtpMailGateway.class, mailGateway);
    }
}

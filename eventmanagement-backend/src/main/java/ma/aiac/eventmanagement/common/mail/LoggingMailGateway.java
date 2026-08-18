package ma.aiac.eventmanagement.common.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "app.mail", name = "enabled", havingValue = "false", matchIfMissing = true)
public class LoggingMailGateway implements MailGateway {

    private static final Logger LOGGER = LoggerFactory.getLogger(LoggingMailGateway.class);

    @Override
    public void send(MailMessage message) {
        LOGGER.info("""
                [MAIL SIMULATION]
                businessRecipient={}
                subject={}

                {}
                """, message.to(), message.subject(), message.body());
    }
}

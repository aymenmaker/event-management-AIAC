package ma.aiac.eventmanagement.common.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "app.mail", name = "enabled", havingValue = "true")
public class SmtpMailGateway implements MailGateway {

    private static final Logger LOGGER = LoggerFactory.getLogger(SmtpMailGateway.class);

    private final JavaMailSender mailSender;
    private final MailProperties properties;

    public SmtpMailGateway(JavaMailSender mailSender, MailProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    @Override
    public void send(MailMessage message) {
        String businessRecipient = message.to();
        String effectiveRecipient = properties.hasTestRecipient()
                ? properties.testRecipient()
                : businessRecipient;
        if (properties.hasTestRecipient()) {
            LOGGER.info("""
                    Mail test redirection:
                    businessRecipient={}
                    effectiveRecipient={}
                    subject={}
                    """, businessRecipient, effectiveRecipient, message.subject());
        }

        SimpleMailMessage email = new SimpleMailMessage();
        email.setFrom(properties.from());
        email.setTo(effectiveRecipient);
        if (properties.hasAdminAddress()) {
            email.setReplyTo(properties.adminAddress());
        }
        email.setSubject(message.subject());
        email.setText(message.body());
        mailSender.send(email);
    }
}

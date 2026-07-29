package ma.aiac.eventmanagement.common.mail;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "app.mail", name = "enabled", havingValue = "true")
public class SmtpMailGateway implements MailGateway {

    private final JavaMailSender mailSender;
    private final MailProperties properties;

    public SmtpMailGateway(JavaMailSender mailSender, MailProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    @Override
    public void send(MailMessage message) {
        SimpleMailMessage email = new SimpleMailMessage();
        email.setFrom(properties.from());
        email.setTo(message.to());
        email.setSubject(message.subject());
        email.setText(message.body());
        mailSender.send(email);
    }
}

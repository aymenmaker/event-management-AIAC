package ma.aiac.eventmanagement.common.mail;

public interface MailGateway {

    void send(MailMessage message);
}

package ma.aiac.eventmanagement.common.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(boolean enabled, String from, String admin) {

    public MailProperties {
        from = from == null || from.isBlank() ? "no-reply@aiac.ma" : from.trim();
        admin = admin == null || admin.isBlank() ? "admin@aiac.ma" : admin.trim();
    }
}

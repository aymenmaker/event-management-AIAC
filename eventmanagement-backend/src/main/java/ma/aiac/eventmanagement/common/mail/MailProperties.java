package ma.aiac.eventmanagement.common.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(
        boolean enabled,
        String from,
        String adminAddress,
        String testRecipient
) {

    public MailProperties {
        from = from == null || from.isBlank() ? "no-reply@aiac.ma" : from.trim();
        adminAddress = adminAddress == null ? "" : adminAddress.trim();
        testRecipient = testRecipient == null ? "" : testRecipient.trim();
    }

    public boolean hasAdminAddress() {
        return !adminAddress.isBlank();
    }

    public boolean hasTestRecipient() {
        return !testRecipient.isBlank();
    }
}

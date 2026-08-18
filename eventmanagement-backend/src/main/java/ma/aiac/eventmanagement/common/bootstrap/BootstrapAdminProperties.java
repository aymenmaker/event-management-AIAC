package ma.aiac.eventmanagement.common.bootstrap;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.bootstrap-admin")
public record BootstrapAdminProperties(
        boolean enabled,
        String email,
        String password,
        String firstName,
        String lastName
) {
    public BootstrapAdminProperties {
        firstName = firstName == null || firstName.isBlank() ? "AIAC" : firstName.trim();
        lastName = lastName == null || lastName.isBlank() ? "Administrator" : lastName.trim();
    }
}

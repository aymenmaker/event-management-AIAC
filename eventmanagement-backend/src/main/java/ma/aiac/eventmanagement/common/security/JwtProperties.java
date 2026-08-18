package ma.aiac.eventmanagement.common.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, Duration expiration) {

    public JwtProperties {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET est obligatoire");
        }
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET doit contenir au moins 32 octets");
        }
        expiration = expiration == null ? Duration.ofHours(24) : expiration;
        if (expiration.isNegative() || expiration.isZero()) {
            throw new IllegalStateException("La durée d'expiration JWT doit être positive");
        }
    }
}

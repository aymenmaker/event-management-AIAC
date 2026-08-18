package ma.aiac.eventmanagement.common.security;

import ma.aiac.eventmanagement.user.Role;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-08-06T10:00:00Z"), ZoneOffset.UTC);

    @Test void usesPlainUtf8SecretAndGeneratesValidToken() {
        JwtService service = new JwtService(new JwtProperties(
                "plain-utf8-secret-that-is-at-least-32-bytes", Duration.ofHours(1)), CLOCK);
        AppUserPrincipal principal = new AppUserPrincipal(5L, "nadia@aiac.test", "encoded", Role.MEMBER, true);
        String token = service.generateToken(principal);
        assertEquals("nadia@aiac.test", service.extractSubject(token));
        assertTrue(service.isValid(token, principal));
    }

    @Test void rejectsShortSecret() {
        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> new JwtProperties("too-short", Duration.ofHours(1)));
        assertTrue(error.getMessage().contains("32 octets"));
    }
}

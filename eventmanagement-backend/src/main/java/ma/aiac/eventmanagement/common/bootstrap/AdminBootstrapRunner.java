package ma.aiac.eventmanagement.common.bootstrap;

import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.common.validation.BcryptPasswordValidator;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@ConditionalOnProperty(prefix = "app.bootstrap-admin", name = "enabled", havingValue = "true")
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger LOGGER = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final BootstrapAdminProperties properties;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminBootstrapRunner(
            BootstrapAdminProperties properties,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        validateProperties();
        String email = TextNormalizer.email(properties.email());

        if (userRepository.existsByEmailIgnoreCase(email)) {
            LOGGER.info("L'administrateur initial existe déjà : {}", email);
            return;
        }

        User admin = new User(
                properties.firstName(),
                properties.lastName(),
                email,
                passwordEncoder.encode(properties.password()),
                Role.ADMIN,
                true
        );
        userRepository.save(admin);
        LOGGER.info("Administrateur initial créé : {}", email);
    }

    private void validateProperties() {
        if (properties.email() == null || properties.email().isBlank()) {
            throw new IllegalStateException("ADMIN_BOOTSTRAP_EMAIL est obligatoire");
        }
        if (properties.password() == null || properties.password().length() < 12) {
            throw new IllegalStateException(
                    "ADMIN_BOOTSTRAP_PASSWORD doit contenir au moins 12 caractères"
            );
        }
        if (!BcryptPasswordValidator.isValid(properties.password())) {
            throw new IllegalStateException(
                    "ADMIN_BOOTSTRAP_PASSWORD ne doit pas dépasser 72 octets (limite BCrypt)"
            );
        }
    }
}

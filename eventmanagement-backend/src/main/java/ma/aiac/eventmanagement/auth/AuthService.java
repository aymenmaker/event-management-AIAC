package ma.aiac.eventmanagement.auth;

import ma.aiac.eventmanagement.auth.dto.AuthResponse;
import ma.aiac.eventmanagement.auth.dto.LoginRequest;
import ma.aiac.eventmanagement.auth.dto.RegisterRequest;
import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.common.security.JwtProperties;
import ma.aiac.eventmanagement.common.security.JwtService;
import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserMapper;
import ma.aiac.eventmanagement.user.UserRepository;
import ma.aiac.eventmanagement.user.dto.UserResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;
    /**
     * Hash compared against when the email is unknown, so that a login attempt
     * costs one BCrypt verification whether or not the account exists. Without
     * it, response time reveals which emails are registered.
     */
    private final String unknownUserHash;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            JwtProperties jwtProperties
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtProperties = jwtProperties;
        this.unknownUserHash = passwordEncoder.encode("unknown-user-timing-equalizer");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = TextNormalizer.email(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw BusinessException.of(
                    ErrorCode.USER_EMAIL_ALREADY_EXISTS,
                    "Un utilisateur existe déjà avec l'email " + email
            );
        }

        User user = new User(
                TextNormalizer.required(request.firstName()),
                TextNormalizer.required(request.lastName()),
                email,
                passwordEncoder.encode(request.password()),
                Role.MEMBER,
                true
        );
        return authenticatedResponse(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = TextNormalizer.email(request.email());
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        String hash = user == null ? unknownUserHash : user.getPasswordHash();
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);

        if (user == null || !user.isEnabled() || !passwordMatches) {
            throw invalidCredentials();
        }
        return authenticatedResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> BusinessException.of(
                        ErrorCode.USER_NOT_FOUND,
                        "Utilisateur authentifié introuvable"
                ));
        return UserMapper.toResponse(user);
    }

    private AuthResponse authenticatedResponse(User user) {
        String token = jwtService.generateToken(AppUserPrincipal.from(user));
        return new AuthResponse(
                UserMapper.toResponse(user),
                token,
                "Bearer",
                jwtProperties.expiration().toSeconds()
        );
    }

    private BusinessException invalidCredentials() {
        return BusinessException.of(
                ErrorCode.INVALID_CREDENTIALS,
                "Email ou mot de passe incorrect"
        );
    }
}

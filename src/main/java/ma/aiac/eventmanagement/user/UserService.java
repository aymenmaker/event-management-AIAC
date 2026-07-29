package ma.aiac.eventmanagement.user;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.user.dto.UserCreateRequest;
import ma.aiac.eventmanagement.user.dto.UserResponse;
import ma.aiac.eventmanagement.user.dto.UserUpdateRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> findAll() {
        return userRepository.findAll().stream()
                .map(UserMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserResponse findById(Long id) {
        return UserMapper.toResponse(getRequired(id));
    }

    @Transactional
    public UserResponse create(UserCreateRequest request) {
        String email = TextNormalizer.email(request.email());
        ensureEmailAvailable(email, null);

        User user = new User(
                TextNormalizer.required(request.firstName()),
                TextNormalizer.required(request.lastName()),
                email,
                passwordEncoder.encode(request.password()),
                request.role(),
                request.enabled() == null || request.enabled()
        );
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse update(Long id, UserUpdateRequest request) {
        User user = getRequired(id);
        String email = TextNormalizer.email(request.email());
        ensureEmailAvailable(email, id);

        user.updateIdentity(
                TextNormalizer.required(request.firstName()),
                TextNormalizer.required(request.lastName()),
                email
        );
        if (request.password() != null && !request.password().isBlank()) {
            user.changePassword(passwordEncoder.encode(request.password()));
        }
        user.changeAccess(request.role(), request.enabled());
        return UserMapper.toResponse(user);
    }

    @Transactional
    public void delete(Long id) {
        getRequired(id).disable();
    }

    private User getRequired(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> BusinessException.of(
                        ErrorCode.USER_NOT_FOUND,
                        "Utilisateur introuvable avec l'identifiant " + id
                ));
    }

    private void ensureEmailAvailable(String email, Long excludedId) {
        boolean exists = excludedId == null
                ? userRepository.existsByEmailIgnoreCase(email)
                : userRepository.existsByEmailIgnoreCaseAndIdNot(email, excludedId);
        if (exists) {
            throw BusinessException.of(
                    ErrorCode.USER_EMAIL_ALREADY_EXISTS,
                    "Un utilisateur existe déjà avec l'email " + email
            );
        }
    }
}

package ma.aiac.eventmanagement.admin.user;

import ma.aiac.eventmanagement.admin.user.dto.AdminUserCreateRequest;
import ma.aiac.eventmanagement.admin.user.dto.AdminUserStatusRequest;
import ma.aiac.eventmanagement.admin.user.dto.AdminUserUpdateRequest;
import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserMapper;
import ma.aiac.eventmanagement.user.UserRepository;
import ma.aiac.eventmanagement.user.dto.UserResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminUserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public Page<UserResponse> findPage(
            Pageable pageable,
            String search,
            UserFunctionFilter function,
            Boolean enabled
    ) {
        Role role = function == null ? null : function == UserFunctionFilter.ADMIN ? Role.ADMIN : Role.MEMBER;
        RequesterType requesterType = function == null || function == UserFunctionFilter.ADMIN
                ? null : RequesterType.valueOf(function.name());
        return userRepository.findAdminPage(
                TextNormalizer.nullable(search), role, requesterType, enabled, pageable
        ).map(UserMapper::toResponse);
    }

    @Transactional
    public UserResponse create(AdminUserCreateRequest request) {
        String email = TextNormalizer.email(request.email());
        ensureEmailAvailable(email, null);
        User user = new User(
                TextNormalizer.required(request.firstName()),
                TextNormalizer.required(request.lastName()),
                email,
                passwordEncoder.encode(request.password()),
                Role.MEMBER,
                requireMemberFunction(request.requesterType()),
                request.enabled() == null || request.enabled()
        );
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse update(Long id, AdminUserUpdateRequest request) {
        User user = getRequired(id);
        String email = TextNormalizer.email(request.email());
        ensureEmailAvailable(email, id);
        user.updateIdentity(
                TextNormalizer.required(request.firstName()),
                TextNormalizer.required(request.lastName()),
                email
        );
        if (user.getRole() == Role.MEMBER) {
            user.changeRequesterType(requireMemberFunction(request.requesterType()));
        }
        return UserMapper.toResponse(user);
    }

    @Transactional
    public UserResponse changeStatus(Long id, AdminUserStatusRequest request) {
        User user = getRequired(id);
        if (user.getRole() == Role.ADMIN) {
            throw BusinessException.of(
                    ErrorCode.FORBIDDEN_OPERATION,
                    "Le statut d'un administrateur ne peut pas être modifié depuis cette interface"
            );
        }
        user.changeAccess(user.getRole(), request.enabled());
        return UserMapper.toResponse(user);
    }

    private RequesterType requireMemberFunction(RequesterType requesterType) {
        if (requesterType == null) {
            throw BusinessException.of(
                    ErrorCode.INVALID_USER_FUNCTION,
                    "Une fonction métier est obligatoire"
            );
        }
        return requesterType;
    }

    private User getRequired(Long id) {
        return userRepository.findById(id).orElseThrow(() -> BusinessException.of(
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

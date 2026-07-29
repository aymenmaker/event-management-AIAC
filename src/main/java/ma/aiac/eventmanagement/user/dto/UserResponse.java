package ma.aiac.eventmanagement.user.dto;

import ma.aiac.eventmanagement.user.Role;

public record UserResponse(
        Long id,
        String firstName,
        String lastName,
        String fullName,
        String email,
        Role role,
        boolean enabled
) {
}

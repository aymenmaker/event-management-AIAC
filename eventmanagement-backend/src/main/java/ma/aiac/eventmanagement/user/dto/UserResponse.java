package ma.aiac.eventmanagement.user.dto;

import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.RequesterType;

public record UserResponse(
        Long id,
        String firstName,
        String lastName,
        String fullName,
        String email,
        Role role,
        RequesterType requesterType,
        boolean enabled
) {
}

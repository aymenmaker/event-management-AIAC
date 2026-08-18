package ma.aiac.eventmanagement.auth.dto;

import ma.aiac.eventmanagement.user.dto.UserResponse;

public record AuthResponse(
        UserResponse user,
        String accessToken,
        String tokenType,
        long expiresInSeconds
) {
}

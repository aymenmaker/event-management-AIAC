package ma.aiac.eventmanagement.user;

import ma.aiac.eventmanagement.user.dto.UserResponse;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getRequesterType(),
                user.isEnabled()
        );
    }
}

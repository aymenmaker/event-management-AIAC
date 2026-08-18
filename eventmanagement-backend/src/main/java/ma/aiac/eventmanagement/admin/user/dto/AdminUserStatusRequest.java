package ma.aiac.eventmanagement.admin.user.dto;

import jakarta.validation.constraints.NotNull;

public record AdminUserStatusRequest(@NotNull Boolean enabled) {
}

package ma.aiac.eventmanagement.admin.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import ma.aiac.eventmanagement.common.validation.BcryptPassword;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import ma.aiac.eventmanagement.user.RequesterType;

public record AdminUserCreateRequest(
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @NotBlank @Email @Size(max = 190) String email,
        @NotNull RequesterType requesterType,
        @NotBlank @BcryptPassword String password,
        Boolean enabled
) {
}

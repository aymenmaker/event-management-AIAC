package ma.aiac.eventmanagement.admin.user;

import jakarta.validation.Valid;
import ma.aiac.eventmanagement.admin.user.dto.AdminUserCreateRequest;
import ma.aiac.eventmanagement.admin.user.dto.AdminUserStatusRequest;
import ma.aiac.eventmanagement.admin.user.dto.AdminUserUpdateRequest;
import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.api.PageResponse;
import ma.aiac.eventmanagement.user.dto.UserResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiRoutes.ADMIN_USERS)
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {
    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GetMapping
    public PageResponse<UserResponse> findAll(
            @PageableDefault(size = 10, sort = "lastName") Pageable pageable,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserFunctionFilter function,
            @RequestParam(required = false) Boolean enabled
    ) {
        return PageResponse.from(adminUserService.findPage(pageable, search, function, enabled));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@Valid @RequestBody AdminUserCreateRequest request) {
        return adminUserService.create(request);
    }

    @PutMapping("/{id}")
    public UserResponse update(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserUpdateRequest request
    ) {
        return adminUserService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public UserResponse changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserStatusRequest request
    ) {
        return adminUserService.changeStatus(id, request);
    }
}

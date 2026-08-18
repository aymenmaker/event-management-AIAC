package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.api.PageResponse;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.participation.dto.ParticipationResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

@RestController
@RequestMapping(ApiRoutes.PARTICIPATIONS)
public class ParticipationController {

    private final ParticipationService participationService;

    public ParticipationController(ParticipationService participationService) {
        this.participationService = participationService;
    }

    @PostMapping("/events/{eventId}")
    @ResponseStatus(HttpStatus.CREATED)
    public ParticipationResponse participate(
            @PathVariable Long eventId,
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return participationService.participate(eventId, principal.id());
    }

    @GetMapping("/my")
    public PageResponse<ParticipationResponse> findMine(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PageableDefault(size = 10, sort = "createdAt", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable
    ) {
        return PageResponse.from(participationService.findMine(principal.id(), pageable));
    }

    @GetMapping
    public PageResponse<ParticipationResponse> findAll(
            @PageableDefault(size = 10, sort = "createdAt", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable
    ) {
        return PageResponse.from(participationService.findPage(pageable));
    }
}

package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.api.ApiRoutes;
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
    public List<ParticipationResponse> findMine(
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return participationService.findMine(principal.id());
    }

    @GetMapping
    public List<ParticipationResponse> findAll() {
        return participationService.findAll();
    }
}

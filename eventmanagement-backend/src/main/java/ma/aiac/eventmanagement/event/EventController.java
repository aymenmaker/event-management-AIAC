package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.api.PageResponse;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.event.dto.EventResponse;
import ma.aiac.eventmanagement.participation.ParticipationService;
import ma.aiac.eventmanagement.participation.dto.EventParticipantsResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping(ApiRoutes.EVENTS)
public class EventController {

    private final EventService eventService;
    private final ParticipationService participationService;

    public EventController(EventService eventService, ParticipationService participationService) {
        this.eventService = eventService;
        this.participationService = participationService;
    }

    @GetMapping
    public PageResponse<EventResponse> findConfirmed(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PageableDefault(size = 10, sort = "reservationRequest.requestedDate") Pageable pageable,
            @RequestParam(required = false) String search
    ) {
        return PageResponse.from(eventService.findConfirmedPage(principal, pageable, search));
    }

    @GetMapping("/history")
    public PageResponse<EventResponse> findHistory(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PageableDefault(size = 10, sort = "reservationRequest.requestedDate", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "false") boolean mine
    ) {
        return PageResponse.from(eventService.findHistoryPage(
                principal, pageable, search, status, mine ? principal.id() : null
        ));
    }

    @GetMapping("/{id}")
    public EventResponse findConfirmedById(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return eventService.findConfirmedById(id, principal);
    }

    @GetMapping("/{id}/participants")
    public EventParticipantsResponse findParticipants(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return participationService.findEventParticipants(id, principal);
    }

    @PutMapping("/{id}/cancel")
    public EventResponse cancel(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return eventService.cancel(id, principal);
    }
}

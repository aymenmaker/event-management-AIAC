package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.event.dto.EventResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping(ApiRoutes.EVENTS)
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<EventResponse> findConfirmed() {
        return eventService.findConfirmed();
    }

    @GetMapping("/{id}")
    public EventResponse findConfirmedById(@PathVariable Long id) {
        return eventService.findConfirmedById(id);
    }

    @PutMapping("/{id}/cancel")
    public EventResponse cancel(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return eventService.cancel(id, principal);
    }
}

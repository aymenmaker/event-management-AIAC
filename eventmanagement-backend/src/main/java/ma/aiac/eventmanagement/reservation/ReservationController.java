package ma.aiac.eventmanagement.reservation;

import jakarta.validation.Valid;
import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.api.PageResponse;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.reservation.dto.ReservationCreateRequest;
import ma.aiac.eventmanagement.reservation.dto.ReservationDecisionRequest;
import ma.aiac.eventmanagement.reservation.dto.ReservationResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.time.LocalDate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping(ApiRoutes.RESERVATIONS)
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse create(
            @Valid @RequestBody ReservationCreateRequest request,
            @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return reservationService.create(request, principal.id());
    }

    @GetMapping("/my")
    public PageResponse<ReservationResponse> findMine(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PageableDefault(size = 10, sort = "createdAt", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable
    ) {
        return PageResponse.from(reservationService.findMine(principal.id(), pageable));
    }

    @GetMapping
    public PageResponse<ReservationResponse> findAll(
            @PageableDefault(size = 10, sort = "createdAt", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable,
            @RequestParam(required = false) ReservationStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) LocalDate date
    ) {
        return PageResponse.from(reservationService.findPage(pageable, status, search, date));
    }

    @GetMapping("/{id}")
    public ReservationResponse findById(@PathVariable Long id) {
        return reservationService.findById(id);
    }

    @PutMapping("/{id}/decision")
    public ReservationResponse decide(
            @PathVariable Long id,
            @Valid @RequestBody ReservationDecisionRequest request
    ) {
        return reservationService.decide(id, request);
    }
}

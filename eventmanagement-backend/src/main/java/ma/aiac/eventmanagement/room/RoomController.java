package ma.aiac.eventmanagement.room;

import jakarta.validation.Valid;
import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.api.PageResponse;
import ma.aiac.eventmanagement.room.dto.RoomAvailabilityResponse;
import ma.aiac.eventmanagement.room.dto.RoomResponse;
import ma.aiac.eventmanagement.room.dto.RoomUpsertRequest;
import ma.aiac.eventmanagement.room.dto.RoomTypeOption;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

@RestController
@RequestMapping(ApiRoutes.ROOMS)
public class RoomController {

    private final RoomService roomService;
    private final RoomAvailabilityService roomAvailabilityService;

    public RoomController(
            RoomService roomService,
            RoomAvailabilityService roomAvailabilityService
    ) {
        this.roomService = roomService;
        this.roomAvailabilityService = roomAvailabilityService;
    }

    @GetMapping
    public PageResponse<RoomResponse> findAll(
            @PageableDefault(size = 10, sort = "number") Pageable pageable,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Boolean active
    ) {
        return PageResponse.from(roomService.findPage(pageable, search, type, active));
    }

    @GetMapping("/types")
    public List<RoomTypeOption> findActiveTypes() { return roomService.findActiveTypes(); }

    @GetMapping("/types/catalog")
    public List<RoomTypeOption> findAllowedTypes() { return roomService.findAllowedTypes(); }

    @GetMapping("/menu")
    public List<RoomResponse> findActiveMenuRooms() { return roomService.findActiveMenuRooms(); }

    @GetMapping("/{id}")
    public RoomResponse findById(@PathVariable Long id) {
        return roomService.findById(id);
    }

    @GetMapping("/{id}/availability")
    public RoomAvailabilityResponse availability(
            @PathVariable Long id,
            @RequestParam LocalDate date
    ) {
        return roomAvailabilityService.getAvailability(id, date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoomResponse create(@Valid @RequestBody RoomUpsertRequest request) {
        return roomService.create(request);
    }

    @PutMapping("/{id}")
    public RoomResponse update(
            @PathVariable Long id,
            @Valid @RequestBody RoomUpsertRequest request
    ) {
        return roomService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        roomService.delete(id);
    }
}

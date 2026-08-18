package ma.aiac.eventmanagement.admin.dashboard;

import ma.aiac.eventmanagement.admin.dashboard.dto.DashboardSummaryResponse;
import ma.aiac.eventmanagement.admin.dashboard.dto.RoomCalendarItem;
import ma.aiac.eventmanagement.admin.dashboard.dto.RoomUsageResponse;
import ma.aiac.eventmanagement.common.api.ApiRoutes;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping(ApiRoutes.ADMIN_DASHBOARD)
@PreAuthorize("hasRole('ADMIN')")
public class DashboardController {
    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public DashboardSummaryResponse summary() {
        return dashboardService.summary();
    }

    @GetMapping("/room-calendar")
    public List<RoomCalendarItem> calendar(
            @RequestParam LocalDate from,
            @RequestParam LocalDate to,
            @RequestParam(required = false) String roomType,
            @RequestParam(required = false) Long roomId
    ) {
        return dashboardService.calendar(from, to, roomType, roomId);
    }

    @GetMapping("/room-usage")
    public List<RoomUsageResponse> roomUsage(
            @RequestParam(defaultValue = "30D") String period,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to
    ) {
        return dashboardService.roomUsage(period, from, to);
    }
}

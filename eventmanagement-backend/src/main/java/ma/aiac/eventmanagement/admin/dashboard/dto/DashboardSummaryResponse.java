package ma.aiac.eventmanagement.admin.dashboard.dto;

public record DashboardSummaryResponse(
        long pendingReservations,
        long upcomingEvents,
        long activeRooms,
        long participations,
        long activeUsers
) {
}

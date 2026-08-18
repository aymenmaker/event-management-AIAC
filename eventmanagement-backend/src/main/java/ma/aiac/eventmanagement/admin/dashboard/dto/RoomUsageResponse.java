package ma.aiac.eventmanagement.admin.dashboard.dto;

public record RoomUsageResponse(
        Long roomId,
        String roomNumber,
        String roomType,
        long usageCount
) {
}

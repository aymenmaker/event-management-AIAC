package ma.aiac.eventmanagement.room.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record RoomAvailabilityResponse(
        Long roomId,
        String roomNumber,
        LocalDate date,
        List<OccupiedSlotResponse> occupiedSlots
) {
    public record OccupiedSlotResponse(
            LocalTime startTime,
            LocalTime endTime,
            String source,
            Long sourceId,
            String title
    ) {
    }
}

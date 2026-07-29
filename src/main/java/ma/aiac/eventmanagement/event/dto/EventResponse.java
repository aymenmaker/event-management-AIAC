package ma.aiac.eventmanagement.event.dto;

import ma.aiac.eventmanagement.event.EventStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record EventResponse(
        Long id,
        String title,
        String description,
        EventStatus status,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        Long roomId,
        String roomNumber,
        String roomType,
        String roomLocation,
        Long organizerId,
        String organizerFullName,
        String organizerEmail,
        Long reservationId,
        LocalDateTime createdAt,
        LocalDateTime cancelledAt
) {
}

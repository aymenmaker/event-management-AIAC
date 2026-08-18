package ma.aiac.eventmanagement.event.dto;

import ma.aiac.eventmanagement.event.EventStatus;
import ma.aiac.eventmanagement.event.EventTemporalStatus;
import ma.aiac.eventmanagement.user.RequesterType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record EventResponse(
        Long id,
        String title,
        String description,
        EventStatus status,
        EventTemporalStatus temporalStatus,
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
        RequesterType organizerRequesterType,
        Long reservationId,
        LocalDateTime createdAt,
        LocalDateTime cancelledAt,
        int participantCount,
        List<ParticipantPreviewResponse> participantPreview
) {
}

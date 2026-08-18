package ma.aiac.eventmanagement.admin.dashboard.dto;

import ma.aiac.eventmanagement.event.EventStatus;
import ma.aiac.eventmanagement.user.RequesterType;

import java.time.LocalDate;
import java.time.LocalTime;

public record RoomCalendarItem(
        Long eventId,
        String title,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        Long roomId,
        String roomNumber,
        String roomType,
        String roomLocation,
        String organizerName,
        RequesterType organizerRequesterType,
        EventStatus status,
        long participantCount
) {
}

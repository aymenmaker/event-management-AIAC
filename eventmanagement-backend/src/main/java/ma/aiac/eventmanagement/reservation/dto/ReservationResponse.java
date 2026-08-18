package ma.aiac.eventmanagement.reservation.dto;

import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.user.RequesterType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record ReservationResponse(
        Long id,
        String eventTitle,
        String eventDescription,
        LocalDate requestedDate,
        LocalTime startTime,
        LocalTime endTime,
        ReservationStatus status,
        LocalDateTime createdAt,
        Long organizerId,
        String organizerFullName,
        String organizerEmail,
        RequesterType organizerRequesterType,
        String requestedRoomType,
        Long roomId,
        String roomNumber,
        String roomType,
        String roomLocation,
        String roomEquipment,
        Integer roomCapacity,
        String rejectionReason
) {
}

package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.reservation.dto.ReservationResponse;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.User;

public final class ReservationMapper {

    private ReservationMapper() {
    }

    public static ReservationResponse toResponse(ReservationRequest reservation) {
        User organizer = reservation.getOrganizer();
        Room room = reservation.getRoom();
        return new ReservationResponse(
                reservation.getId(),
                reservation.getEventTitle(),
                reservation.getEventDescription(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getStatus(),
                reservation.getCreatedAt(),
                organizer.getId(),
                organizer.getFullName(),
                organizer.getEmail(),
                room.getId(),
                room.getNumber(),
                room.getType(),
                room.getLocation()
        );
    }
}

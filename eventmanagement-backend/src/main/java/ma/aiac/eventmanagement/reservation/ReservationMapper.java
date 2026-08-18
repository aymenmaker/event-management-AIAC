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
                organizer.getRequesterType(),
                reservation.getRequestedRoomType(),
                room == null ? null : room.getId(),
                room == null ? null : room.getNumber(),
                room == null ? null : room.getType(),
                room == null ? null : room.getLocation(),
                room == null ? null : room.getEquipment(),
                room == null ? null : room.getCapacity(),
                reservation.getStatus() == ReservationStatus.REJECTED
                        ? reservation.getAdminMessage() : null
        );
    }
}

package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.event.dto.EventResponse;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.User;

public final class EventMapper {

    private EventMapper() {
    }

    public static EventResponse toResponse(Event event) {
        ReservationRequest reservation = event.getReservationRequest();
        Room room = reservation.getRoom();
        User organizer = reservation.getOrganizer();

        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStatus(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                room.getId(),
                room.getNumber(),
                room.getType(),
                room.getLocation(),
                organizer.getId(),
                organizer.getFullName(),
                organizer.getEmail(),
                reservation.getId(),
                event.getCreatedAt(),
                event.getCancelledAt()
        );
    }
}

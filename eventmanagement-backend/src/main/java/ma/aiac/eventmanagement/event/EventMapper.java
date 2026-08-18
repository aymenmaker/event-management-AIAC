package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.event.dto.EventResponse;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.User;
import java.time.Clock;
import java.util.List;
import ma.aiac.eventmanagement.event.dto.ParticipantPreviewResponse;

public final class EventMapper {

    private EventMapper() {
    }

    public static EventResponse toResponse(Event event, Clock clock) {
        return toResponse(event, clock, 0, null);
    }

    public static EventResponse toResponse(
            Event event,
            Clock clock,
            int participantCount,
            List<ParticipantPreviewResponse> participantPreview
    ) {
        ReservationRequest reservation = event.getReservationRequest();
        Room room = reservation.getRoom();
        User organizer = reservation.getOrganizer();

        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStatus(),
                EventTemporalStatus.of(event, clock),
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
                organizer.getRequesterType(),
                reservation.getId(),
                event.getCreatedAt(),
                event.getCancelledAt(),
                participantCount,
                participantPreview
        );
    }
}

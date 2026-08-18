package ma.aiac.eventmanagement.participation.dto;

import java.util.List;

public record EventParticipantsResponse(
        Long eventId,
        String eventTitle,
        Long organizerId,
        int participantCount,
        List<EventParticipantResponse> participants
) {
}

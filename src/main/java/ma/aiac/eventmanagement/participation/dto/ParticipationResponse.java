package ma.aiac.eventmanagement.participation.dto;

import java.time.LocalDateTime;

public record ParticipationResponse(
        Long id,
        Long eventId,
        String eventTitle,
        Long memberId,
        String memberFullName,
        String memberEmail,
        LocalDateTime createdAt
) {
}

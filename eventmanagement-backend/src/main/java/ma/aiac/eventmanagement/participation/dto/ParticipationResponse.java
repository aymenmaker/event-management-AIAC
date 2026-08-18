package ma.aiac.eventmanagement.participation.dto;

import ma.aiac.eventmanagement.user.RequesterType;

import java.time.LocalDateTime;

public record ParticipationResponse(
        Long id,
        Long eventId,
        String eventTitle,
        Long memberId,
        String memberFullName,
        String memberEmail,
        RequesterType memberRequesterType,
        LocalDateTime createdAt
) {
}

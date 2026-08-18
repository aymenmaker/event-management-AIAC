package ma.aiac.eventmanagement.participation.dto;

import java.time.LocalDateTime;
import ma.aiac.eventmanagement.user.RequesterType;

public record EventParticipantResponse(
        Long participationId,
        Long memberId,
        String fullName,
        String email,
        RequesterType requesterType,
        LocalDateTime registeredAt
) {
}

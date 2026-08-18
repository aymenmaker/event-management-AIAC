package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.participation.dto.ParticipationResponse;
import ma.aiac.eventmanagement.user.User;

public final class ParticipationMapper {

    private ParticipationMapper() {
    }

    public static ParticipationResponse toResponse(Participation participation) {
        User member = participation.getMember();
        return new ParticipationResponse(
                participation.getId(),
                participation.getEvent().getId(),
                participation.getEvent().getTitle(),
                member.getId(),
                member.getFullName(),
                member.getEmail(),
                member.getRequesterType(),
                participation.getCreatedAt()
        );
    }
}

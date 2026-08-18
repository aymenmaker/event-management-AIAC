package ma.aiac.eventmanagement.participation.dto;

public record EventParticipantPreviewRow(
        Long eventId,
        Long memberId,
        String fullName
) {}

package ma.aiac.eventmanagement.room.dto;

public record RoomResponse(
        Long id,
        String number,
        String type,
        int capacity,
        String equipment,
        String location,
        boolean active
) {
}

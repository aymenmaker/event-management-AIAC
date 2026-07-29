package ma.aiac.eventmanagement.room;

import ma.aiac.eventmanagement.room.dto.RoomResponse;

public final class RoomMapper {

    private RoomMapper() {
    }

    public static RoomResponse toResponse(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getNumber(),
                room.getType(),
                room.getCapacity(),
                room.getEquipment(),
                room.getLocation(),
                room.isActive()
        );
    }
}

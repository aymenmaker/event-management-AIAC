package ma.aiac.eventmanagement.room.dto;

import ma.aiac.eventmanagement.room.RoomType;

public record RoomTypeOption(String value, String label) {
    public static RoomTypeOption from(RoomType type) {
        return new RoomTypeOption(type.name(), type.label());
    }
}

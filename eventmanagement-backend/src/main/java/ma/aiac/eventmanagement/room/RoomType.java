package ma.aiac.eventmanagement.room;

import java.util.Arrays;

public enum RoomType {
    SALLE_INFORMATIQUE("Salle informatique"),
    SALLE_CONFERENCE("Salle de conférence"),
    LABORATOIRE("Laboratoire"),
    AMPHITHEATRE("Amphithéâtre"),
    SALLE_REUNION("Salle de réunion"),
    SALLE_FORMATION("Salle de formation"),
    SALLE_MULTIMEDIA("Salle multimédia"),
    SALLE_SIMULATION("Salle de simulation"),
    SALLE_EXAMEN("Salle d’examen"),
    SALLE_VISIOCONFERENCE("Salle de visioconférence");

    private final String label;

    RoomType(String label) { this.label = label; }

    public String label() { return label; }

    public static RoomType parse(String value) {
        if (value == null) throw new IllegalArgumentException("Le type de salle est obligatoire");
        String normalized = value.trim();
        return Arrays.stream(values())
                .filter(type -> type.name().equalsIgnoreCase(normalized)
                        || type.label.equalsIgnoreCase(normalized))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Type de salle non autorisé : " + value));
    }
}

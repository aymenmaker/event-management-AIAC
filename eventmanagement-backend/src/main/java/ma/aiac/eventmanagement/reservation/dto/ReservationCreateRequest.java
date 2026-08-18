package ma.aiac.eventmanagement.reservation.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public record ReservationCreateRequest(
        @Size(max = 255, message = "Le titre ne peut pas dépasser 255 caractères")
        String eventTitle,

        @NotBlank(message = "La description de l'événement est obligatoire")
        @Size(max = 2000, message = "La description ne peut pas dépasser 2000 caractères")
        String eventDescription,

        @NotNull(message = "La date demandée est obligatoire")
        @FutureOrPresent(message = "La date demandée ne peut pas être dans le passé")
        LocalDate requestedDate,

        @NotNull(message = "L'heure de début est obligatoire")
        LocalTime startTime,

        @NotNull(message = "L'heure de fin est obligatoire")
        LocalTime endTime,

        @NotBlank(message = "Le type de salle souhaité est obligatoire")
        @Size(max = 100, message = "Le type de salle ne peut pas dépasser 100 caractères")
        String requestedRoomType
) {
}

package ma.aiac.eventmanagement.room.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RoomUpsertRequest(
        @NotBlank(message = "Le numéro de la salle est obligatoire")
        @Size(max = 50, message = "Le numéro ne peut pas dépasser 50 caractères")
        String number,

        @NotBlank(message = "Le type de la salle est obligatoire")
        @Size(max = 100, message = "Le type ne peut pas dépasser 100 caractères")
        String type,

        @NotNull(message = "La capacité est obligatoire")
        @Min(value = 1, message = "La capacité doit être supérieure à 0")
        @Max(value = 10000, message = "La capacité est trop élevée")
        Integer capacity,

        @Size(max = 1000, message = "La description du matériel ne peut pas dépasser 1000 caractères")
        String equipment,

        @NotBlank(message = "La localisation est obligatoire")
        @Size(max = 255, message = "La localisation ne peut pas dépasser 255 caractères")
        String location,

        Boolean active
) {
}

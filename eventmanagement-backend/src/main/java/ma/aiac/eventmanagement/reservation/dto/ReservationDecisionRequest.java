package ma.aiac.eventmanagement.reservation.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import ma.aiac.eventmanagement.reservation.ReservationStatus;

public record ReservationDecisionRequest(
        @NotNull(message = "La décision est obligatoire")
        ReservationStatus status,
        Long roomId,
        @Size(max = 2000, message = "Le motif du refus ne peut pas dépasser 2000 caractères")
        String rejectionReason
) {
}

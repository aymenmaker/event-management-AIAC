package ma.aiac.eventmanagement.reservation.dto;

import jakarta.validation.constraints.NotNull;
import ma.aiac.eventmanagement.reservation.ReservationStatus;

public record ReservationDecisionRequest(
        @NotNull(message = "La décision est obligatoire")
        ReservationStatus status
) {
}

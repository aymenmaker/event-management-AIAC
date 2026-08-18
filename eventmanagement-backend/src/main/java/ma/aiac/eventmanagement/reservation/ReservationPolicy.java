package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.reservation.dto.ReservationCreateRequest;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
public class ReservationPolicy {

    private final Clock clock;

    public ReservationPolicy(Clock clock) {
        this.clock = clock;
    }

    public void validateCreation(ReservationCreateRequest request) {
        if (!request.endTime().isAfter(request.startTime())) {
            throw BusinessException.of(
                    ErrorCode.INVALID_RESERVATION_TIME,
                    "L'heure de fin doit être postérieure à l'heure de début"
            );
        }

        LocalDateTime start = LocalDateTime.of(request.requestedDate(), request.startTime());
        if (!start.isAfter(LocalDateTime.now(clock))) {
            throw BusinessException.of(
                    ErrorCode.INVALID_RESERVATION_TIME,
                    "Le début de la réservation doit être dans le futur"
            );
        }
    }

    public void validateApproval(ReservationRequest reservation) {
        LocalDateTime start = LocalDateTime.of(
                reservation.getRequestedDate(),
                reservation.getStartTime()
        );
        if (!start.isAfter(LocalDateTime.now(clock))) {
            throw BusinessException.of(
                    ErrorCode.INVALID_RESERVATION_TIME,
                    "Une réservation passée ne peut pas être approuvée"
            );
        }
    }

    public String normalizeTitle(String title, String description) {
        if (title != null && !title.isBlank()) {
            return title.trim();
        }
        String normalizedDescription = description.trim();
        int maxLength = Math.min(normalizedDescription.length(), 120);
        return normalizedDescription.substring(0, maxLength);
    }
}

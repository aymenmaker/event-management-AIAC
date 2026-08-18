package ma.aiac.eventmanagement.reservation;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import ma.aiac.eventmanagement.reservation.dto.ReservationCreateRequest;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.*;

class ReservationCreateRequestValidationTest {
    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test void requestedRoomTypeIsRequired() {
        ReservationCreateRequest request = new ReservationCreateRequest("Atelier", "Description",
                LocalDate.now().plusDays(2), LocalTime.of(10, 0), LocalTime.of(11, 0), " ");
        assertTrue(validator.validate(request).stream()
                .anyMatch(error -> error.getPropertyPath().toString().equals("requestedRoomType")));
    }

    @Test void memberCreationContractHasNoRoomId() {
        assertDoesNotThrow(() -> ReservationCreateRequest.class.getDeclaredMethod("requestedRoomType"));
        assertThrows(NoSuchMethodException.class,
                () -> ReservationCreateRequest.class.getDeclaredMethod("roomId"));
    }

    @Test void responseContractDoesNotExposeCredentials() {
        var componentNames = java.util.Arrays.stream(
                        ma.aiac.eventmanagement.reservation.dto.ReservationResponse.class.getRecordComponents())
                .map(java.lang.reflect.RecordComponent::getName)
                .toList();
        assertTrue(componentNames.contains("rejectionReason"));
        assertFalse(componentNames.contains("password"));
        assertFalse(componentNames.contains("passwordHash"));
        assertFalse(componentNames.contains("accessToken"));
    }
}

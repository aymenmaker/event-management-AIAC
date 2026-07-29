package ma.aiac.eventmanagement.common.exception;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND),
    USER_EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT),
    ROOM_NOT_FOUND(HttpStatus.NOT_FOUND),
    ROOM_NUMBER_ALREADY_EXISTS(HttpStatus.CONFLICT),
    ROOM_INACTIVE(HttpStatus.CONFLICT),
    RESERVATION_NOT_FOUND(HttpStatus.NOT_FOUND),
    INVALID_RESERVATION_TIME(HttpStatus.BAD_REQUEST),
    INVALID_RESERVATION_DECISION(HttpStatus.BAD_REQUEST),
    RESERVATION_ALREADY_PROCESSED(HttpStatus.CONFLICT),
    RESERVATION_CONFLICT(HttpStatus.CONFLICT),
    EVENT_NOT_FOUND(HttpStatus.NOT_FOUND),
    EVENT_ALREADY_EXISTS(HttpStatus.CONFLICT),
    EVENT_CANCELLATION_NOT_ALLOWED(HttpStatus.BAD_REQUEST),
    FORBIDDEN_OPERATION(HttpStatus.FORBIDDEN),
    PARTICIPATION_ALREADY_EXISTS(HttpStatus.CONFLICT),
    DATA_INTEGRITY_VIOLATION(HttpStatus.CONFLICT);

    private final HttpStatus status;

    ErrorCode(HttpStatus status) {
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}

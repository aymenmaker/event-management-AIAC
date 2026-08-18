package ma.aiac.eventmanagement.event;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import ma.aiac.eventmanagement.common.persistence.CreatedAtEntity;
import ma.aiac.eventmanagement.reservation.ReservationRequest;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "events",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_event_reservation",
                columnNames = "reservation_request_id"
        )
)
public class Event extends CreatedAtEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventStatus status = EventStatus.CONFIRMED;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_request_id", nullable = false, unique = true)
    private ReservationRequest reservationRequest;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    protected Event() {
    }

    public Event(String title, String description, ReservationRequest reservationRequest) {
        this.title = title;
        this.description = description;
        this.reservationRequest = reservationRequest;
        this.status = EventStatus.CONFIRMED;
    }

    public void cancel(LocalDateTime cancelledAt) {
        this.status = EventStatus.CANCELLED;
        this.cancelledAt = cancelledAt;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public EventStatus getStatus() {
        return status;
    }

    public ReservationRequest getReservationRequest() {
        return reservationRequest;
    }

    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }
}

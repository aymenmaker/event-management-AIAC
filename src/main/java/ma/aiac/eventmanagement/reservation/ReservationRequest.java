package ma.aiac.eventmanagement.reservation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import ma.aiac.eventmanagement.common.persistence.CreatedAtEntity;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.User;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "reservation_requests")
public class ReservationRequest extends CreatedAtEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_title", length = 255)
    private String eventTitle;

    @Column(name = "event_description", nullable = false, length = 2000)
    private String eventDescription;

    @Column(name = "requested_date", nullable = false)
    private LocalDate requestedDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status = ReservationStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organizer_id", nullable = false)
    private User organizer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    protected ReservationRequest() {
    }

    public ReservationRequest(
            String eventTitle,
            String eventDescription,
            LocalDate requestedDate,
            LocalTime startTime,
            LocalTime endTime,
            User organizer,
            Room room
    ) {
        this.eventTitle = eventTitle;
        this.eventDescription = eventDescription;
        this.requestedDate = requestedDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.organizer = organizer;
        this.room = room;
        this.status = ReservationStatus.PENDING;
    }

    public void approve() {
        status = ReservationStatus.APPROVED;
    }

    public void reject() {
        status = ReservationStatus.REJECTED;
    }

    public void cancel() {
        status = ReservationStatus.CANCELLED;
    }

    public Long getId() {
        return id;
    }

    public String getEventTitle() {
        return eventTitle;
    }

    public String getEventDescription() {
        return eventDescription;
    }

    public LocalDate getRequestedDate() {
        return requestedDate;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public ReservationStatus getStatus() {
        return status;
    }

    public User getOrganizer() {
        return organizer;
    }

    public Room getRoom() {
        return room;
    }
}

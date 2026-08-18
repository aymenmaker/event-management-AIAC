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

    // New requests require this value through the DTO. Database nullability is retained
    // for historical rows created before room-type requests were introduced.
    @Column(name = "requested_room_type", length = 100)
    private String requestedRoomType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id")
    private Room room;

    @Column(name = "admin_message", length = 2000)
    private String adminMessage;

    protected ReservationRequest() {
    }

    public ReservationRequest(
            String eventTitle,
            String eventDescription,
            LocalDate requestedDate,
            LocalTime startTime,
            LocalTime endTime,
            User organizer,
            String requestedRoomType
    ) {
        this.eventTitle = eventTitle;
        this.eventDescription = eventDescription;
        this.requestedDate = requestedDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.organizer = organizer;
        this.requestedRoomType = requestedRoomType;
        this.status = ReservationStatus.PENDING;
    }

    /** Compatibility constructor for persisted/test historical reservations. */
    public ReservationRequest(String eventTitle, String eventDescription, LocalDate requestedDate,
            LocalTime startTime, LocalTime endTime, User organizer, Room room) {
        this(eventTitle, eventDescription, requestedDate, startTime, endTime, organizer, room.getType());
        this.room = room;
    }

    public void approve(Room room) {
        this.room = room;
        this.adminMessage = null;
        status = ReservationStatus.APPROVED;
    }

    public void approve() { approve(room); }

    public void reject(String adminMessage) {
        this.adminMessage = adminMessage;
        status = ReservationStatus.REJECTED;
    }

    public void reject() { reject(adminMessage); }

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

    public String getRequestedRoomType() { return requestedRoomType; }

    public String getAdminMessage() { return adminMessage; }
}

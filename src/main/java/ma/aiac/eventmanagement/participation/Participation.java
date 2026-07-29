package ma.aiac.eventmanagement.participation;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import ma.aiac.eventmanagement.common.persistence.CreatedAtEntity;
import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.user.User;

@Entity
@Table(
        name = "participations",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_participation_event_member",
                columnNames = {"event_id", "member_id"}
        )
)
public class Participation extends CreatedAtEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    protected Participation() {
    }

    public Participation(Event event, User member) {
        this.event = event;
        this.member = member;
    }

    public Long getId() {
        return id;
    }

    public Event getEvent() {
        return event;
    }

    public User getMember() {
        return member;
    }
}

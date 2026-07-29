package ma.aiac.eventmanagement.room;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "rooms")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String number;

    @Column(name = "room_type", nullable = false, length = 100)
    private String type;

    @Column(nullable = false)
    private int capacity;

    @Column(length = 1000)
    private String equipment;

    @Column(nullable = false, length = 255)
    private String location;

    @Column(nullable = false)
    private boolean active = true;

    protected Room() {
    }

    public Room(
            String number,
            String type,
            int capacity,
            String equipment,
            String location,
            boolean active
    ) {
        update(number, type, capacity, equipment, location, active);
    }

    public void update(
            String number,
            String type,
            int capacity,
            String equipment,
            String location,
            boolean active
    ) {
        this.number = number;
        this.type = type;
        this.capacity = capacity;
        this.equipment = equipment;
        this.location = location;
        this.active = active;
    }

    public void deactivate() {
        this.active = false;
    }

    public Long getId() {
        return id;
    }

    public String getNumber() {
        return number;
    }

    public String getType() {
        return type;
    }

    public int getCapacity() {
        return capacity;
    }

    public String getEquipment() {
        return equipment;
    }

    public String getLocation() {
        return location;
    }

    public boolean isActive() {
        return active;
    }
}

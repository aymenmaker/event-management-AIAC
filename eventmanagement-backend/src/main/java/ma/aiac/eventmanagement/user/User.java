package ma.aiac.eventmanagement.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String firstName;

    @Column(nullable = false, length = 100)
    private String lastName;

    @Column(nullable = false, unique = true, length = 190)
    private String email;

    @Column(name = "password", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(name = "requester_type", length = 50)
    private RequesterType requesterType;

    @Column(nullable = false)
    private boolean enabled = true;

    protected User() {
    }

    public User(
            String firstName,
            String lastName,
            String email,
            String passwordHash,
            Role role,
            boolean enabled
    ) {
        this(firstName, lastName, email, passwordHash, role, null, enabled);
    }

    public User(
            String firstName,
            String lastName,
            String email,
            String passwordHash,
            Role role,
            RequesterType requesterType,
            boolean enabled
    ) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.requesterType = requesterType;
        this.enabled = enabled;
    }

    public void updateIdentity(String firstName, String lastName, String email) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
    }

    public void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public void changeAccess(Role role, boolean enabled) {
        this.role = role;
        this.enabled = enabled;
    }

    public void changeRequesterType(RequesterType requesterType) {
        this.requesterType = requesterType;
    }

    public void disable() {
        this.enabled = false;
    }

    public Long getId() {
        return id;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getFullName() {
        return firstName + " " + lastName;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Role getRole() {
        return role;
    }

    public RequesterType getRequesterType() {
        return requesterType;
    }

    public boolean isEnabled() {
        return enabled;
    }
}

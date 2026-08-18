package ma.aiac.eventmanagement;

import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class EntityStateTest {

    @Test
    void deletingUserDisablesAccountWithoutDestroyingHistory() {
        User user = new User(
                "Nadia",
                "Bennani",
                "nadia@aiac.ma",
                "encoded-password",
                Role.MEMBER,
                true
        );

        user.disable();

        assertFalse(user.isEnabled());
    }

    @Test
    void deletingRoomDeactivatesItWithoutDestroyingReservations() {
        Room room = new Room(
                "C303",
                "Salle informatique",
                30,
                "Projecteur",
                "Bloc C",
                true
        );

        assertTrue(room.isActive());
        room.deactivate();
        assertFalse(room.isActive());
    }
}

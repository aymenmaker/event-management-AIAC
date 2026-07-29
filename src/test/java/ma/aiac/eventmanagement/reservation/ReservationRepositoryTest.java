package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@Transactional
class ReservationRepositoryTest {

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Test
    void detectsOverlapButAllowsAdjacentSlotsAndIgnoresPending() {
        User user = userRepository.save(new User(
                "Grace",
                "Hopper",
                "grace@aiac.ma",
                "encoded-password",
                Role.MEMBER,
                true
        ));
        Room room = roomRepository.save(new Room(
                "TEST-1",
                "Cours",
                20,
                "Écran",
                "Bloc Test",
                true
        ));
        LocalDate date = LocalDate.now().plusDays(10);

        ReservationRequest approved = new ReservationRequest(
                "Cours",
                "Cours approuvé",
                date,
                LocalTime.of(10, 0),
                LocalTime.of(11, 0),
                user,
                room
        );
        approved.approve();
        reservationRepository.saveAndFlush(approved);

        assertTrue(reservationRepository.existsApprovedConflict(
                room.getId(), date, LocalTime.of(10, 30), LocalTime.of(11, 30)
        ));
        assertFalse(reservationRepository.existsApprovedConflict(
                room.getId(), date, LocalTime.of(11, 0), LocalTime.of(12, 0)
        ));

        ReservationRequest pending = new ReservationRequest(
                "Réunion",
                "Demande en attente",
                date,
                LocalTime.of(13, 0),
                LocalTime.of(14, 0),
                user,
                room
        );
        reservationRepository.saveAndFlush(pending);

        assertFalse(reservationRepository.existsApprovedConflict(
                room.getId(), date, LocalTime.of(13, 15), LocalTime.of(13, 45)
        ));
    }
}

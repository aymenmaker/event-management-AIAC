package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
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

    @Test
    void persistsPendingRequestWithoutRoomAndKeepsAssignmentMessages() {
        User user = userRepository.save(new User(
                "Nadia", "Bennani", "nadia-pending@aiac.ma", "encoded-password",
                Role.MEMBER, true
        ));
        ReservationRequest pending = new ReservationRequest(
                "Atelier", "Atelier cybersécurité", LocalDate.now().plusDays(15),
                LocalTime.of(10, 0), LocalTime.of(12, 0), user, "Salle informatique"
        );

        ReservationRequest saved = reservationRepository.saveAndFlush(pending);

        assertNull(saved.getRoom());
        assertNull(saved.getAdminMessage());
        assertEquals("Salle informatique", saved.getRequestedRoomType());

        saved.reject("Aucune salle disponible.");
        reservationRepository.flush();
        ReservationRequest reloaded = reservationRepository.findDetailedById(saved.getId()).orElseThrow();
        assertEquals("Aucune salle disponible.", reloaded.getAdminMessage());
    }

    @Test
    void adminPageIncludesNewestPendingRequestWithoutAssignedRoom() {
        User professor = userRepository.save(new User(
                "Nadia", "Bennani", "nadia-admin-page@aiac.ma", "encoded-password",
                Role.MEMBER, RequesterType.PROFESSEUR, true
        ));
        ReservationRequest pending = reservationRepository.saveAndFlush(new ReservationRequest(
                "Nouvelle conférence", "Demande créée par un professeur",
                LocalDate.now().plusDays(20), LocalTime.of(12, 0), LocalTime.of(13, 0),
                professor, "Salle de conférence"
        ));

        var page = reservationRepository.findPage(
                null,
                null,
                null,
                PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        assertTrue(page.getContent().stream().anyMatch(item -> item.getId().equals(pending.getId())));
        assertEquals(pending.getId(), page.getContent().getFirst().getId());
    }
}

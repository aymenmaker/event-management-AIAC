package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.common.security.JwtService;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDate;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class ReservationAdminVisibilityTest {
    @Autowired private WebApplicationContext context;
    @Autowired private UserRepository userRepository;
    @Autowired private RoomRepository roomRepository;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    private MockMvc mvc;
    private User professor;
    private User director;
    private User admin;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        professor = saveUser("Nadia", "Professeur", "reservation-professor@aiac.test", Role.MEMBER, RequesterType.PROFESSEUR);
        director = saveUser("Taha", "Directeur", "reservation-director@aiac.test", Role.MEMBER, RequesterType.DIRECTEUR);
        admin = saveUser("Youssef", "Admin", "reservation-admin@aiac.test", Role.ADMIN, null);
        roomRepository.save(new Room(
                "VISIBILITY-ROOM", "Salle de conférence", 40, "Écran", "Bloc Test", true
        ));
    }

    @Test
    void professorAndDirectorPendingRequestsArePersistedAndVisibleToAdmin() throws Exception {
        long pendingBefore = reservationRepository.countByStatus(ReservationStatus.PENDING);

        createReservation(professor, "Demande Professeur")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.requestedRoomType").value("Salle de conférence"))
                .andExpect(jsonPath("$.roomId").value(nullValue()))
                .andExpect(jsonPath("$.organizerFullName").value("Nadia Professeur"))
                .andExpect(jsonPath("$.organizerRequesterType").value("PROFESSEUR"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        createReservation(director, "Demande Directeur")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.roomId").value(nullValue()))
                .andExpect(jsonPath("$.organizerRequesterType").value("DIRECTEUR"));

        var persisted = reservationRepository.findAllByOrderByCreatedAtDesc();
        assertThat(persisted).extracting(ReservationRequest::getEventTitle)
                .contains("Demande Professeur", "Demande Directeur");
        assertThat(persisted).filteredOn(item -> item.getEventTitle().startsWith("Demande "))
                .allSatisfy(item -> {
                    assertThat(item.getStatus()).isEqualTo(ReservationStatus.PENDING);
                    assertThat(item.getRoom()).isNull();
                    assertThat(item.getOrganizer()).isNotNull();
                    assertThat(item.getCreatedAt()).isNotNull();
                });

        mvc.perform(get("/api/reservations")
                        .param("page", "0").param("size", "10").param("sort", "createdAt,desc")
                        .header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].eventTitle", hasItem("Demande Professeur")))
                .andExpect(jsonPath("$.content[*].eventTitle", hasItem("Demande Directeur")))
                .andExpect(jsonPath("$.content[0].eventTitle").value("Demande Directeur"));

        mvc.perform(get("/api/reservations")
                        .param("page", "0").param("size", "10")
                        .param("sort", "createdAt,desc").param("status", "PENDING")
                        .header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].eventTitle", hasItem("Demande Professeur")))
                .andExpect(jsonPath("$.content[*].eventTitle", hasItem("Demande Directeur")));

        mvc.perform(get("/api/reservations")
                        .header(HttpHeaders.AUTHORIZATION, bearer(professor)))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/admin/dashboard/summary")
                        .header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingReservations").value(pendingBefore + 2));
    }

    private org.springframework.test.web.servlet.ResultActions createReservation(User organizer, String title)
            throws Exception {
        String date = LocalDate.now().plusDays(30).toString();
        return mvc.perform(post("/api/reservations")
                .header(HttpHeaders.AUTHORIZATION, bearer(organizer))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"eventTitle":"%s","eventDescription":"Flux complet de visibilité admin","requestedDate":"%s","startTime":"12:00:00","endTime":"13:00:00","requestedRoomType":"SALLE_CONFERENCE"}
                        """.formatted(title, date)));
    }

    private User saveUser(
            String firstName, String lastName, String email, Role role, RequesterType requesterType
    ) {
        return userRepository.save(new User(
                firstName, lastName, email, passwordEncoder.encode("Temporary123!"),
                role, requesterType, true
        ));
    }

    private String bearer(User user) {
        return "Bearer " + jwtService.generateToken(AppUserPrincipal.from(user));
    }
}

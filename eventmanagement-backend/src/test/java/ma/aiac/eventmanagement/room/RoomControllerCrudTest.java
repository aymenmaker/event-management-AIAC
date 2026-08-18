package ma.aiac.eventmanagement.room;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;

@SpringBootTest
@Transactional
class RoomControllerCrudTest {
    @Autowired WebApplicationContext context;
    @Autowired RoomRepository rooms;
    MockMvc mvc;

    @BeforeEach void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test void adminCreatesUpdatesDeactivatesAndReactivatesWithoutPhysicalDeletion() throws Exception {
        String createdBody = mvc.perform(post("/api/rooms")
                        .with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roomJson("LABORATOIRE", 40, true)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.number").value("T101"))
                .andExpect(jsonPath("$.type").value("Laboratoire"))
                .andReturn().getResponse().getContentAsString();
        Long id = new com.fasterxml.jackson.databind.ObjectMapper().readTree(createdBody).get("id").asLong();

        mvc.perform(put("/api/rooms/{id}", id).with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roomJson("SALLE_INFORMATIQUE", 32, true)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.capacity").value(32));

        mvc.perform(delete("/api/rooms/{id}", id).with(user("admin@aiac.ma").roles("ADMIN")))
                .andExpect(status().isNoContent());
        assertThat(rooms.findById(id)).isPresent().get().extracting(Room::isActive).isEqualTo(false);

        mvc.perform(put("/api/rooms/{id}", id).with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roomJson("SALLE_INFORMATIQUE", 32, true)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(true));
    }

    @Test void duplicateNumberAndInvalidCapacityAreRejected() throws Exception {
        rooms.save(new Room("T101", "Laboratoire", 20, null, "Bloc T", true));
        mvc.perform(post("/api/rooms").with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON).content(roomJson("LABORATOIRE", 40, true)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ROOM_NUMBER_ALREADY_EXISTS"));
        mvc.perform(post("/api/rooms").with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON).content(roomJson("LABORATOIRE", 0, true)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.capacity").exists());
    }

    @Test void memberCannotCreateOrModifyRoom() throws Exception {
        Room room = rooms.save(new Room("T102", "Laboratoire", 20, null, "Bloc T", true));
        mvc.perform(post("/api/rooms").with(user("member@aiac.ma").roles("MEMBER"))
                        .contentType(MediaType.APPLICATION_JSON).content(roomJson("LABORATOIRE", 20, true)))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/rooms/{id}", room.getId()).with(user("member@aiac.ma").roles("MEMBER"))
                        .contentType(MediaType.APPLICATION_JSON).content(roomJson("LABORATOIRE", 30, true)))
                .andExpect(status().isForbidden());
    }

    @Test void menuEndpointReturnsRealActiveRoomsAndExcludesInactiveRooms() throws Exception {
        rooms.save(new Room("MENU-ACTIVE", "Laboratoire", 24, "Microscopes", "Bloc M", true));
        rooms.save(new Room("MENU-INACTIVE", "Laboratoire", 24, null, "Bloc M", false));

        mvc.perform(get("/api/rooms/menu").with(user("admin@aiac.ma").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].number", hasItem("MENU-ACTIVE")))
                .andExpect(jsonPath("$[*].number", not(hasItem("MENU-INACTIVE"))))
                .andExpect(jsonPath("$[?(@.number == 'MENU-ACTIVE')].type", hasItem("Laboratoire")))
                .andExpect(jsonPath("$[?(@.number == 'MENU-ACTIVE')].active", hasItem(true)));
    }

    private String roomJson(String type, int capacity, boolean active) {
        return """
                {"number":"T101","type":"%s","capacity":%d,"equipment":"Écran","location":"Bloc T","active":%s}
                """.formatted(type, capacity, active);
    }
}

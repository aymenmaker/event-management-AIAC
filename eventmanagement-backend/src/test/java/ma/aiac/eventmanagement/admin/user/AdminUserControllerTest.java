package ma.aiac.eventmanagement.admin.user;

import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class AdminUserControllerTest {
    @Autowired private WebApplicationContext context;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void adminCanCreateProfessorAndDirectorThenFilterAndPaginate() throws Exception {
        create("Nadia", "Bennani", "nadia.users.test@aiac.ma", "PROFESSEUR")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("MEMBER"))
                .andExpect(jsonPath("$.requesterType").value("PROFESSEUR"));
        create("Taha", "Bellar", "taha.users.test@aiac.ma", "DIRECTEUR")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("MEMBER"))
                .andExpect(jsonPath("$.requesterType").value("DIRECTEUR"));

        mvc.perform(get("/api/admin/users")
                        .param("page", "0").param("size", "1")
                        .param("search", "nadia.users.test")
                        .param("function", "PROFESSEUR")
                        .param("enabled", "true")
                        .with(user("admin@aiac.ma").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].fullName").value("Nadia Bennani"))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void adminCanCreateAndFilterEveryMemberFunctionWithoutGrantingAdminRole() throws Exception {
        for (RequesterType function : RequesterType.values()) {
            String email = "function." + function.name().toLowerCase() + "@aiac.test";
            create("Compte", function.name(), email, function.name())
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.role").value("MEMBER"))
                    .andExpect(jsonPath("$.requesterType").value(function.name()));

            mvc.perform(get("/api/admin/users")
                            .param("page", "0").param("size", "1")
                            .param("search", email)
                            .param("function", function.name())
                            .with(user("admin@aiac.ma").roles("ADMIN")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.page").value(0))
                    .andExpect(jsonPath("$.size").value(1))
                    .andExpect(jsonPath("$.totalElements").value(1))
                    .andExpect(jsonPath("$.content[0].role").value("MEMBER"))
                    .andExpect(jsonPath("$.content[0].requesterType").value(function.name()));
        }
    }

    @Test
    void adminCanUpdateAndDeactivateThenReactivateWithoutDeletingUser() throws Exception {
        User existing = userRepository.save(new User(
                "Nadia", "Bennani", "nadia.status.test@aiac.ma", passwordEncoder.encode("Temporary123!"),
                Role.MEMBER, RequesterType.PROFESSEUR, true
        ));

        mvc.perform(put("/api/admin/users/{id}", existing.getId())
                        .with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Taha","lastName":"Bellar","email":"taha.status.test@aiac.ma","requesterType":"DIRECTEUR"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Taha Bellar"))
                .andExpect(jsonPath("$.requesterType").value("DIRECTEUR"));

        mvc.perform(patch("/api/admin/users/{id}/status", existing.getId())
                        .with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(false));
        assertThat(userRepository.findById(existing.getId())).isPresent();
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"taha.status.test@aiac.ma\",\"password\":\"Temporary123!\"}"))
                .andExpect(status().isUnauthorized());

        mvc.perform(patch("/api/admin/users/{id}/status", existing.getId())
                        .with(user("admin@aiac.ma").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(true));
        assertThat(userRepository.findById(existing.getId())).get().extracting(User::isEnabled).isEqualTo(true);
    }

    @Test
    void memberCannotAdministerUsers() throws Exception {
        mvc.perform(get("/api/admin/users").with(user("member@aiac.ma").roles("MEMBER")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/users").with(user("member@aiac.ma").roles("MEMBER"))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    private org.springframework.test.web.servlet.ResultActions create(
            String firstName, String lastName, String email, String requesterType
    ) throws Exception {
        return mvc.perform(post("/api/admin/users")
                .with(user("admin@aiac.ma").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"firstName":"%s","lastName":"%s","email":"%s","requesterType":"%s","password":"Temporary123!","enabled":true}
                        """.formatted(firstName, lastName, email, requesterType)));
    }
}

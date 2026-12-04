package ma.aiac.eventmanagement;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Malformed client input must produce a 4xx JSON error, never a 500.
 */
@SpringBootTest
class RequestHardeningTests {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    @Test
    void unknownSortPropertyIsRejectedAsBadRequest() throws Exception {
        mockMvc.perform(get("/api/rooms")
                        .param("sort", "doesNotExist")
                        .with(user("admin@aiac.ma").roles("ADMIN")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_REQUEST"));
    }

    @Test
    void registrationRejectsPasswordsBcryptCannotHash() throws Exception {
        String password = "a".repeat(80);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Long","lastName":"Password","email":"long.pw@aiac.ma","password":"%s"}
                                """.formatted(password)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void registrationRejectsMultiByteTextOverBcryptLimit() throws Exception {
        // 40 characters but 80 UTF-8 bytes: BCrypt only accepts 72 bytes.
        String password = "é".repeat(40);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Multi","lastName":"Byte","email":"multi.byte@aiac.ma","password":"%s"}
                                """.formatted(password)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void registrationAcceptsPasswordAtBcryptLimit() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Exact","lastName":"Limit","email":"exact.limit@aiac.ma","password":"%s"}
                                """.formatted("c".repeat(72))))
                .andExpect(status().isCreated());
    }

    @Test
    void oversizedPageRequestIsCapped() throws Exception {
        mockMvc.perform(get("/api/rooms")
                        .param("size", "5000")
                        .with(user("admin@aiac.ma").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100));
    }

    @Test
    void loginWithOverlongPasswordIsAnInvalidCredential() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"nobody@aiac.ma","password":"%s"}
                                """.formatted("b".repeat(120))))
                .andExpect(status().is4xxClientError());
    }
}

package ma.aiac.eventmanagement.user;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class UserMapperTest {
    @Test
    void exposesBusinessTypeWithoutChangingSecurityRole() {
        User user = new User(
                "Nadia", "Bennani", "nadia@aiac.ma", "encoded",
                Role.MEMBER, RequesterType.PROFESSEUR, true
        );

        var response = UserMapper.toResponse(user);

        assertThat(response.role()).isEqualTo(Role.MEMBER);
        assertThat(response.requesterType()).isEqualTo(RequesterType.PROFESSEUR);
    }
}

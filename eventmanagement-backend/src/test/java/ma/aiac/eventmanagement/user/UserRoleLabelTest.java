package ma.aiac.eventmanagement.user;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class UserRoleLabelTest {
    private static final Map<RequesterType, String> LABELS = Map.of(
            RequesterType.ETUDIANT, "Étudiant",
            RequesterType.PROFESSEUR, "Professeur",
            RequesterType.DIRECTEUR, "Directeur",
            RequesterType.PERSONNEL_ADMINISTRATIF, "Personnel administratif",
            RequesterType.RESPONSABLE_DEPARTEMENT, "Responsable de département",
            RequesterType.RESPONSABLE_FILIERE, "Responsable de filière"
    );

    @ParameterizedTest
    @EnumSource(RequesterType.class)
    void exposesReadableBusinessFunctionWithoutTechnicalMemberRole(RequesterType requesterType) {
        assertThat(UserRoleLabel.of(Role.MEMBER, requesterType))
                .isEqualTo(LABELS.get(requesterType))
                .isNotEqualTo("MEMBER")
                .isNotEqualTo("Demandeur");
    }
}

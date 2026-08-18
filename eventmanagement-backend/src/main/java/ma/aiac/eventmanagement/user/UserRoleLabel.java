package ma.aiac.eventmanagement.user;

/** Libellé français centralisé, distinct des autorisations Spring Security. */
public final class UserRoleLabel {

    private UserRoleLabel() {
    }

    public static String of(User user) {
        return of(user.getRole(), user.getRequesterType());
    }

    public static String of(Role role, RequesterType requesterType) {
        if (role == Role.ADMIN) {
            return "Administrateur";
        }
        if (requesterType == null) return "Utilisateur AIAC";
        return switch (requesterType) {
            case ETUDIANT -> "Étudiant";
            case PROFESSEUR -> "Professeur";
            case DIRECTEUR -> "Directeur";
            case PERSONNEL_ADMINISTRATIF -> "Personnel administratif";
            case RESPONSABLE_DEPARTEMENT -> "Responsable de département";
            case RESPONSABLE_FILIERE -> "Responsable de filière";
        };
    }
}

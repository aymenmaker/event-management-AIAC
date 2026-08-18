package ma.aiac.eventmanagement.user;

/**
 * Fonction métier d'un demandeur AIAC. Elle est volontairement indépendante
 * du {@link Role rôle de sécurité} utilisé par Spring Security et le JWT.
 */
public enum RequesterType {
    ETUDIANT,
    PROFESSEUR,
    DIRECTEUR,
    PERSONNEL_ADMINISTRATIF,
    RESPONSABLE_DEPARTEMENT,
    RESPONSABLE_FILIERE
}

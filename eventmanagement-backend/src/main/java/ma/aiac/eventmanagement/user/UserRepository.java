package ma.aiac.eventmanagement.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;
import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByEnabledTrue();

    List<User> findAllByRoleAndEnabledTrueOrderByLastNameAscFirstNameAsc(Role role);

    @Query("""
            select user from User user
            where (:search is null
                   or lower(user.firstName) like lower(concat('%', :search, '%'))
                   or lower(user.lastName) like lower(concat('%', :search, '%'))
                   or lower(user.email) like lower(concat('%', :search, '%'))
                   or lower(concat(concat(user.firstName, ' '), user.lastName)) like lower(concat('%', :search, '%')))
              and (:role is null or user.role = :role)
              and (:requesterType is null or user.requesterType = :requesterType)
              and (:enabled is null or user.enabled = :enabled)
            """)
    Page<User> findAdminPage(
            @Param("search") String search,
            @Param("role") Role role,
            @Param("requesterType") RequesterType requesterType,
            @Param("enabled") Boolean enabled,
            Pageable pageable
    );
}

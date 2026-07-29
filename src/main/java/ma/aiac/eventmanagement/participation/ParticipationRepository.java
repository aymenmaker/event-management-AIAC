package ma.aiac.eventmanagement.participation;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParticipationRepository extends JpaRepository<Participation, Long> {

    boolean existsByEventIdAndMemberId(Long eventId, Long memberId);

    @EntityGraph(attributePaths = {"event", "member"})
    List<Participation> findAllByMemberIdOrderByCreatedAtDesc(Long memberId);

    @EntityGraph(attributePaths = {"event", "member"})
    List<Participation> findAllByOrderByCreatedAtDesc();
}

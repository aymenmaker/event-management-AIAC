package ma.aiac.eventmanagement.participation;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Collection;
import ma.aiac.eventmanagement.participation.dto.EventParticipantPreviewRow;
import ma.aiac.eventmanagement.user.User;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ParticipationRepository extends JpaRepository<Participation, Long> {

    boolean existsByEventIdAndMemberId(Long eventId, Long memberId);

    long countByEventId(Long eventId);

    @Query("""
            select count(distinct lower(participation.member.email))
            from Participation participation
            where participation.event.id = :eventId
              and participation.member.id <> :excludedMemberId
            """)
    long countDistinctMemberEmailsByEventIdExcludingMemberId(
            @Param("eventId") Long eventId,
            @Param("excludedMemberId") Long excludedMemberId
    );

    @Query("""
            select distinct participation.member
            from Participation participation
            where participation.event.id = :eventId
            order by participation.member.lastName, participation.member.firstName
            """)
    List<User> findDistinctMembersByEventId(@Param("eventId") Long eventId);

    @EntityGraph(attributePaths = {"event", "member"})
    List<Participation> findAllByMemberIdOrderByCreatedAtDesc(Long memberId);

    @EntityGraph(attributePaths = {"event", "member"})
    Page<Participation> findAllByMemberId(Long memberId, Pageable pageable);

    @EntityGraph(attributePaths = {"event", "member"})
    List<Participation> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"event", "member"})
    Page<Participation> findAllBy(Pageable pageable);

    @EntityGraph(attributePaths = {"member"})
    List<Participation> findAllByEventIdOrderByCreatedAtAsc(Long eventId);

    @Query("""
            select new ma.aiac.eventmanagement.participation.dto.EventParticipantPreviewRow(
                participation.event.id,
                participation.member.id,
                concat(concat(participation.member.firstName, ' '), participation.member.lastName)
            )
            from Participation participation
            where participation.event.id in :eventIds
            order by participation.event.id, participation.createdAt
            """)
    List<EventParticipantPreviewRow> findPreviewRowsByEventIds(@Param("eventIds") Collection<Long> eventIds);
}

package ma.aiac.eventmanagement.reservation;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<ReservationRequest, Long> {

    @EntityGraph(attributePaths = {"organizer", "room"})
    List<ReservationRequest> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"organizer", "room"})
    List<ReservationRequest> findAllByOrganizerIdOrderByCreatedAtDesc(Long organizerId);

    @EntityGraph(attributePaths = {"organizer", "room"})
    @Query("select reservation from ReservationRequest reservation where reservation.id = :id")
    Optional<ReservationRequest> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"organizer", "room"})
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select reservation from ReservationRequest reservation where reservation.id = :id")
    Optional<ReservationRequest> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"organizer", "room"})
    List<ReservationRequest> findAllByRoomIdAndRequestedDateAndStatusOrderByStartTimeAsc(
            Long roomId,
            LocalDate requestedDate,
            ReservationStatus status
    );

    @Query("""
            select count(reservation)
            from ReservationRequest reservation
            where reservation.room.id = :roomId
              and reservation.requestedDate = :requestedDate
              and reservation.status = :status
              and reservation.startTime < :endTime
              and reservation.endTime > :startTime
            """)
    long countTimeConflicts(
            @Param("roomId") Long roomId,
            @Param("requestedDate") LocalDate requestedDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("status") ReservationStatus status
    );

    default boolean existsApprovedConflict(
            Long roomId,
            LocalDate requestedDate,
            LocalTime startTime,
            LocalTime endTime
    ) {
        return countTimeConflicts(
                roomId,
                requestedDate,
                startTime,
                endTime,
                ReservationStatus.APPROVED
        ) > 0;
    }
}

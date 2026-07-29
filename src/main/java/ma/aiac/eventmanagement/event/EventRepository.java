package ma.aiac.eventmanagement.event;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long> {

    boolean existsByReservationRequestId(Long reservationRequestId);

    @EntityGraph(attributePaths = {
            "reservationRequest",
            "reservationRequest.organizer",
            "reservationRequest.room"
    })
    List<Event> findAllByStatusOrderByReservationRequestRequestedDateAscReservationRequestStartTimeAsc(
            EventStatus status
    );

    @EntityGraph(attributePaths = {
            "reservationRequest",
            "reservationRequest.organizer",
            "reservationRequest.room"
    })
    @Query("select event from Event event where event.id = :id")
    Optional<Event> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {
            "reservationRequest",
            "reservationRequest.organizer",
            "reservationRequest.room"
    })
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select event from Event event where event.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"reservationRequest"})
    List<Event> findAllByReservationRequestRoomIdAndReservationRequestRequestedDateAndStatusOrderByReservationRequestStartTimeAsc(
            Long roomId,
            LocalDate requestedDate,
            EventStatus status
    );
}

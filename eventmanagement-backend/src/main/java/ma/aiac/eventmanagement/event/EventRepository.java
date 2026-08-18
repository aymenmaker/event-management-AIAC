package ma.aiac.eventmanagement.event;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.time.LocalTime;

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
            "reservationRequest", "reservationRequest.organizer", "reservationRequest.room"
    })
    @Query("select event from Event event order by event.reservationRequest.requestedDate desc, event.reservationRequest.startTime desc")
    List<Event> findAllDetailed();

    @EntityGraph(attributePaths = {
            "reservationRequest", "reservationRequest.organizer", "reservationRequest.room"
    })
    @Query("""
            select event from Event event
            where event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
              and (event.reservationRequest.requestedDate > :today
                   or (event.reservationRequest.requestedDate = :today
                       and event.reservationRequest.startTime > :now))
              and (:search is null
                   or lower(event.title) like lower(concat('%', :search, '%'))
                   or lower(event.description) like lower(concat('%', :search, '%'))
                   or lower(event.reservationRequest.organizer.firstName) like lower(concat('%', :search, '%'))
                   or lower(event.reservationRequest.organizer.lastName) like lower(concat('%', :search, '%'))
                   or lower(event.reservationRequest.room.number) like lower(concat('%', :search, '%')))
              and (:excludedOrganizerId is null
                   or event.reservationRequest.organizer.id <> :excludedOrganizerId)
            """)
    Page<Event> findUpcomingPage(
            @Param("today") LocalDate today,
            @Param("now") LocalTime now,
            @Param("search") String search,
            @Param("excludedOrganizerId") Long excludedOrganizerId,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {
            "reservationRequest", "reservationRequest.organizer", "reservationRequest.room"
    })
    @Query("""
            select event from Event event
            where (:search is null
                   or lower(event.title) like lower(concat('%', :search, '%'))
                   or lower(event.description) like lower(concat('%', :search, '%'))
                   or lower(event.reservationRequest.organizer.firstName) like lower(concat('%', :search, '%'))
                   or lower(event.reservationRequest.organizer.lastName) like lower(concat('%', :search, '%'))
                   or lower(event.reservationRequest.room.number) like lower(concat('%', :search, '%')))
              and (
                   :filter = 'ALL'
                   or (:filter = 'CANCELLED' and event.status = ma.aiac.eventmanagement.event.EventStatus.CANCELLED)
                   or (:filter = 'UPCOMING' and event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
                       and (event.reservationRequest.requestedDate > :today
                            or (event.reservationRequest.requestedDate = :today and event.reservationRequest.startTime > :now)))
                   or (:filter = 'ONGOING' and event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
                       and event.reservationRequest.requestedDate = :today
                       and event.reservationRequest.startTime <= :now
                       and event.reservationRequest.endTime > :now)
                   or (:filter = 'COMPLETED' and event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
                       and (event.reservationRequest.requestedDate < :today
                            or (event.reservationRequest.requestedDate = :today and event.reservationRequest.endTime <= :now)))
              )
              and (:organizerId is null or event.reservationRequest.organizer.id = :organizerId)
            """)
    Page<Event> findHistoryPage(
            @Param("today") LocalDate today,
            @Param("now") LocalTime now,
            @Param("search") String search,
            @Param("filter") String filter,
            @Param("organizerId") Long organizerId,
            Pageable pageable
    );

    long countByStatusAndReservationRequestRequestedDateGreaterThanEqual(
            EventStatus status,
            LocalDate date
    );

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

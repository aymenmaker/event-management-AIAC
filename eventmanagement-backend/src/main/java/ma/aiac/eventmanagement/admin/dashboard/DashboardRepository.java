package ma.aiac.eventmanagement.admin.dashboard;

import ma.aiac.eventmanagement.admin.dashboard.dto.RoomCalendarItem;
import ma.aiac.eventmanagement.admin.dashboard.dto.RoomUsageResponse;
import ma.aiac.eventmanagement.event.Event;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface DashboardRepository extends Repository<Event, Long> {

    @Query("""
            select count(event) from Event event
            where event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
              and (event.reservationRequest.requestedDate > :today
                   or (event.reservationRequest.requestedDate = :today
                       and event.reservationRequest.startTime > :now))
            """)
    long countUpcoming(@Param("today") LocalDate today, @Param("now") LocalTime now);

    @Query("""
            select new ma.aiac.eventmanagement.admin.dashboard.dto.RoomCalendarItem(
                event.id,
                event.title,
                reservation.requestedDate,
                reservation.startTime,
                reservation.endTime,
                room.id,
                room.number,
                room.type,
                room.location,
                concat(concat(organizer.firstName, ' '), organizer.lastName),
                organizer.requesterType,
                event.status,
                count(participation.id)
            )
            from Event event
            join event.reservationRequest reservation
            join reservation.room room
            join reservation.organizer organizer
            left join Participation participation on participation.event = event
            where event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
              and reservation.requestedDate between :from and :to
              and (:roomId is null or room.id = :roomId)
              and (:roomType is null or lower(room.type) = lower(:roomType))
            group by event.id, event.title, reservation.requestedDate,
                     reservation.startTime, reservation.endTime,
                     room.id, room.number, room.type, room.location,
                     organizer.firstName, organizer.lastName, organizer.requesterType,
                     event.status
            order by reservation.requestedDate, reservation.startTime, room.number
            """)
    List<RoomCalendarItem> findCalendar(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            @Param("roomId") Long roomId,
            @Param("roomType") String roomType
    );

    @Query("""
            select new ma.aiac.eventmanagement.admin.dashboard.dto.RoomUsageResponse(
                room.id, room.number, room.type, count(event.id)
            )
            from Room room
            left join ReservationRequest reservation
              on reservation.room = room
             and reservation.status = ma.aiac.eventmanagement.reservation.ReservationStatus.APPROVED
             and reservation.requestedDate between :from and :to
            left join Event event
              on event.reservationRequest = reservation
             and event.status = ma.aiac.eventmanagement.event.EventStatus.CONFIRMED
            group by room.id, room.number, room.type
            order by count(event.id) desc, room.number asc
            """)
    List<RoomUsageResponse> findRoomUsage(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );
}

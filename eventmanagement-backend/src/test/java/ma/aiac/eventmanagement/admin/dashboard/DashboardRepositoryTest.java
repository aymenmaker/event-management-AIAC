package ma.aiac.eventmanagement.admin.dashboard;

import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.event.EventRepository;
import ma.aiac.eventmanagement.reservation.ReservationRepository;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.RequesterType;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class DashboardRepositoryTest {
    @Autowired private DashboardRepository dashboardRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private RoomRepository roomRepository;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private EventRepository eventRepository;

    @Test
    void calendarAndUsageUseConfirmedEventsAndKeepRoomsWithZeroUsage() {
        User requester = userRepository.save(new User(
                "Nadia", "Bennani", "dashboard-nadia@aiac.ma", "encoded",
                Role.MEMBER, RequesterType.PROFESSEUR, true
        ));
        Room usedRoom = roomRepository.save(new Room(
                "DASH-D101", "Salle de conférence", 80, "Écran", "Bloc D", true
        ));
        Room unusedRoom = roomRepository.save(new Room(
                "DASH-A101", "Laboratoire", 30, null, "Bloc A", true
        ));
        LocalDate date = LocalDate.of(2026, 8, 10);
        ReservationRequest reservation = new ReservationRequest(
                "Conférence", "Conférence aéronautique", date,
                LocalTime.NOON, LocalTime.of(13, 0), requester, usedRoom
        );
        reservation.approve(usedRoom);
        reservationRepository.saveAndFlush(reservation);
        eventRepository.saveAndFlush(new Event("Conférence", "Conférence aéronautique", reservation));

        var calendar = dashboardRepository.findCalendar(date, date, null, null);
        var usage = dashboardRepository.findRoomUsage(date.minusDays(1), date.plusDays(1));

        assertThat(calendar).singleElement().satisfies(item -> {
            assertThat(item.roomNumber()).isEqualTo("DASH-D101");
            assertThat(item.organizerName()).isEqualTo("Nadia Bennani");
            assertThat(item.organizerRequesterType()).isEqualTo(RequesterType.PROFESSEUR);
        });
        assertThat(usage).anySatisfy(item -> {
            assertThat(item.roomId()).isEqualTo(usedRoom.getId());
            assertThat(item.usageCount()).isEqualTo(1);
        }).anySatisfy(item -> {
            assertThat(item.roomId()).isEqualTo(unusedRoom.getId());
            assertThat(item.usageCount()).isZero();
        });
    }
}

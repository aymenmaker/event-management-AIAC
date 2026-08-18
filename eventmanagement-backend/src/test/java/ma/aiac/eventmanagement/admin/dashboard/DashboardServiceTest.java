package ma.aiac.eventmanagement.admin.dashboard;

import ma.aiac.eventmanagement.admin.dashboard.dto.RoomUsageResponse;
import ma.aiac.eventmanagement.participation.ParticipationRepository;
import ma.aiac.eventmanagement.reservation.ReservationRepository;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {
    @Mock private DashboardRepository dashboardRepository;
    @Mock private ReservationRepository reservationRepository;
    @Mock private RoomRepository roomRepository;
    @Mock private ParticipationRepository participationRepository;
    @Mock private UserRepository userRepository;
    private DashboardService service;

    @BeforeEach
    void setUp() {
        service = new DashboardService(
                dashboardRepository,
                reservationRepository,
                roomRepository,
                participationRepository,
                userRepository,
                Clock.fixed(Instant.parse("2026-08-11T11:00:00Z"), ZoneOffset.UTC)
        );
    }

    @Test
    void summaryUsesDatabaseCounts() {
        when(reservationRepository.countByStatus(ReservationStatus.PENDING)).thenReturn(7L);
        when(dashboardRepository.countUpcoming(LocalDate.of(2026, 8, 11), java.time.LocalTime.of(11, 0)))
                .thenReturn(12L);
        when(roomRepository.countByActiveTrue()).thenReturn(8L);
        when(participationRepository.count()).thenReturn(42L);
        when(userRepository.countByEnabledTrue()).thenReturn(47L);

        var summary = service.summary();

        assertThat(summary.pendingReservations()).isEqualTo(7);
        assertThat(summary.upcomingEvents()).isEqualTo(12);
        assertThat(summary.activeRooms()).isEqualTo(8);
        assertThat(summary.participations()).isEqualTo(42);
        assertThat(summary.activeUsers()).isEqualTo(47);
    }

    @Test
    void usageForThirtyDaysStopsAtTodayAndKeepsDatabaseResult() {
        var expected = List.of(new RoomUsageResponse(4L, "D101", "Salle de conférence", 18L));
        when(dashboardRepository.findRoomUsage(
                LocalDate.of(2026, 7, 13), LocalDate.of(2026, 8, 11)
        )).thenReturn(expected);

        assertThat(service.roomUsage("30D", null, null)).isEqualTo(expected);
        verify(dashboardRepository).findRoomUsage(
                LocalDate.of(2026, 7, 13), LocalDate.of(2026, 8, 11)
        );
    }
}

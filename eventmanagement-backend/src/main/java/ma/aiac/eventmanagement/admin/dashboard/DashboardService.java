package ma.aiac.eventmanagement.admin.dashboard;

import ma.aiac.eventmanagement.admin.dashboard.dto.DashboardSummaryResponse;
import ma.aiac.eventmanagement.admin.dashboard.dto.RoomCalendarItem;
import ma.aiac.eventmanagement.admin.dashboard.dto.RoomUsageResponse;
import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.participation.ParticipationRepository;
import ma.aiac.eventmanagement.reservation.ReservationRepository;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.room.RoomType;
import ma.aiac.eventmanagement.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class DashboardService {
    private final DashboardRepository dashboardRepository;
    private final ReservationRepository reservationRepository;
    private final RoomRepository roomRepository;
    private final ParticipationRepository participationRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public DashboardService(
            DashboardRepository dashboardRepository,
            ReservationRepository reservationRepository,
            RoomRepository roomRepository,
            ParticipationRepository participationRepository,
            UserRepository userRepository,
            Clock clock
    ) {
        this.dashboardRepository = dashboardRepository;
        this.reservationRepository = reservationRepository;
        this.roomRepository = roomRepository;
        this.participationRepository = participationRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse summary() {
        LocalDateTime now = LocalDateTime.now(clock);
        return new DashboardSummaryResponse(
                reservationRepository.countByStatus(ReservationStatus.PENDING),
                dashboardRepository.countUpcoming(now.toLocalDate(), now.toLocalTime()),
                roomRepository.countByActiveTrue(),
                participationRepository.count(),
                userRepository.countByEnabledTrue()
        );
    }

    @Transactional(readOnly = true)
    public List<RoomCalendarItem> calendar(
            LocalDate from,
            LocalDate to,
            String roomType,
            Long roomId
    ) {
        validateRange(from, to, 62);
        String normalizedType = null;
        if (roomType != null && !roomType.isBlank()) {
            try {
                normalizedType = RoomType.parse(roomType).label();
            } catch (IllegalArgumentException exception) {
                throw BusinessException.of(ErrorCode.ROOM_TYPE_INVALID, exception.getMessage());
            }
        }
        return dashboardRepository.findCalendar(from, to, roomId, normalizedType);
    }

    @Transactional(readOnly = true)
    public List<RoomUsageResponse> roomUsage(
            String period,
            LocalDate customFrom,
            LocalDate customTo
    ) {
        LocalDate today = LocalDate.now(clock);
        LocalDate from;
        LocalDate to = today;
        String normalized = period == null ? "30D" : period.trim().toUpperCase();
        switch (normalized) {
            case "7D" -> from = today.minusDays(6);
            case "30D" -> from = today.minusDays(29);
            case "3M" -> from = today.minusMonths(3).plusDays(1);
            case "YEAR" -> from = today.withDayOfYear(1);
            case "CUSTOM" -> {
                if (customFrom == null || customTo == null) {
                    throw invalidRange("Les dates de début et de fin sont obligatoires");
                }
                from = customFrom;
                to = customTo.isAfter(today) ? today : customTo;
            }
            default -> throw invalidRange("Période de statistiques non autorisée");
        }
        validateRange(from, to, 3700);

        // Une utilisation correspond à un événement confirmé, lié à une demande
        // approuvée, dont le créneau a eu lieu au plus tard aujourd'hui.
        return dashboardRepository.findRoomUsage(from, to);
    }

    private void validateRange(LocalDate from, LocalDate to, long maxDays) {
        if (from == null || to == null || from.isAfter(to)) {
            throw invalidRange("La période demandée est invalide");
        }
        if (from.plusDays(maxDays).isBefore(to)) {
            throw invalidRange("La période demandée est trop étendue");
        }
    }

    private BusinessException invalidRange(String message) {
        return BusinessException.of(ErrorCode.INVALID_DATE_RANGE, message);
    }
}

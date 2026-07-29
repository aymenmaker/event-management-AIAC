package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.event.dto.EventResponse;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.user.Role;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    public EventService(
            EventRepository eventRepository,
            NotificationService notificationService,
            Clock clock
    ) {
        this.eventRepository = eventRepository;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Transactional
    public Event createFromApprovedReservation(ReservationRequest reservation) {
        if (reservation.getStatus() != ReservationStatus.APPROVED) {
            throw BusinessException.of(
                    ErrorCode.INVALID_RESERVATION_DECISION,
                    "Un événement ne peut être créé que pour une réservation approuvée"
            );
        }
        if (eventRepository.existsByReservationRequestId(reservation.getId())) {
            throw BusinessException.of(
                    ErrorCode.EVENT_ALREADY_EXISTS,
                    "Un événement existe déjà pour cette réservation"
            );
        }

        Event event = new Event(
                reservation.getEventTitle(),
                reservation.getEventDescription(),
                reservation
        );
        return eventRepository.save(event);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> findConfirmed() {
        return eventRepository
                .findAllByStatusOrderByReservationRequestRequestedDateAscReservationRequestStartTimeAsc(
                        EventStatus.CONFIRMED
                )
                .stream()
                .map(EventMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse findConfirmedById(Long id) {
        Event event = findDetailed(id);
        if (event.getStatus() != EventStatus.CONFIRMED) {
            throw eventNotFound(id);
        }
        return EventMapper.toResponse(event);
    }

    @Transactional
    public EventResponse cancel(Long id, AppUserPrincipal principal) {
        Event event = eventRepository.findByIdForUpdate(id)
                .orElseThrow(() -> eventNotFound(id));

        if (event.getStatus() != EventStatus.CONFIRMED) {
            throw BusinessException.of(
                    ErrorCode.EVENT_CANCELLATION_NOT_ALLOWED,
                    "L'événement n'est pas confirmé"
            );
        }

        ReservationRequest reservation = event.getReservationRequest();
        boolean admin = principal.role() == Role.ADMIN;
        boolean organizer = reservation.getOrganizer().getId().equals(principal.id());

        if (!admin && !organizer) {
            throw BusinessException.of(
                    ErrorCode.FORBIDDEN_OPERATION,
                    "Seul l'organisateur ou un administrateur peut annuler cet événement"
            );
        }

        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime eventStart = LocalDateTime.of(
                reservation.getRequestedDate(),
                reservation.getStartTime()
        );
        if (!admin && now.isAfter(eventStart.minusHours(24))) {
            throw BusinessException.of(
                    ErrorCode.EVENT_CANCELLATION_NOT_ALLOWED,
                    "L'annulation doit être effectuée au moins 24 heures avant le début"
            );
        }

        event.cancel(now);
        reservation.cancel();
        notificationService.eventCancelled(event);
        return EventMapper.toResponse(event);
    }

    private Event findDetailed(Long id) {
        return eventRepository.findDetailedById(id)
                .orElseThrow(() -> eventNotFound(id));
    }

    private BusinessException eventNotFound(Long id) {
        return BusinessException.of(
                ErrorCode.EVENT_NOT_FOUND,
                "Événement introuvable avec l'identifiant " + id
        );
    }
}

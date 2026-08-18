package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.event.dto.EventResponse;
import ma.aiac.eventmanagement.event.dto.ParticipantPreviewResponse;
import ma.aiac.eventmanagement.participation.ParticipationRepository;
import ma.aiac.eventmanagement.participation.dto.EventParticipantPreviewRow;
import ma.aiac.eventmanagement.reservation.ReservationRequest;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import ma.aiac.eventmanagement.common.util.TextNormalizer;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final NotificationService notificationService;
    private final Clock clock;
    private final ParticipationRepository participationRepository;
    private final UserRepository userRepository;

    public EventService(
            EventRepository eventRepository,
            NotificationService notificationService,
            Clock clock,
            ParticipationRepository participationRepository,
            UserRepository userRepository
    ) {
        this.eventRepository = eventRepository;
        this.notificationService = notificationService;
        this.clock = clock;
        this.participationRepository = participationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Event createFromApprovedReservation(ReservationRequest reservation) {
        if (reservation.getStatus() != ReservationStatus.APPROVED) {
            throw BusinessException.of(
                    ErrorCode.INVALID_RESERVATION_DECISION,
                    "Un événement ne peut être créé que pour une réservation approuvée"
            );
        }
        if (reservation.getRoom() == null) {
            throw BusinessException.of(ErrorCode.ROOM_REQUIRED_FOR_APPROVAL,
                    "Un événement confirmé doit avoir une salle");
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
        return findConfirmed(null);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> findConfirmed(AppUserPrincipal principal) {
        List<Event> events = eventRepository
                .findAllByStatusOrderByReservationRequestRequestedDateAscReservationRequestStartTimeAsc(
                        EventStatus.CONFIRMED
                )
                .stream()
                .filter(event -> EventTemporalStatus.of(event, clock) == EventTemporalStatus.UPCOMING)
                .toList();
        return toResponses(events, principal);
    }

    @Transactional(readOnly = true)
    public Page<EventResponse> findConfirmedPage(
            AppUserPrincipal principal,
            Pageable pageable,
            String search
    ) {
        LocalDateTime now = LocalDateTime.now(clock);
        return mapPage(eventRepository.findUpcomingPage(
                now.toLocalDate(), now.toLocalTime(), TextNormalizer.nullable(search),
                principal.role() == Role.MEMBER ? principal.id() : null, pageable
        ), principal);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> findHistory() {
        return findHistory(null);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> findHistory(AppUserPrincipal principal) {
        return toResponses(eventRepository.findAllDetailed(), principal);
    }

    @Transactional(readOnly = true)
    public Page<EventResponse> findHistoryPage(
            AppUserPrincipal principal,
            Pageable pageable,
            String search,
            String filter,
            Long organizerId
    ) {
        String normalizedFilter = filter == null ? "ALL" : filter.trim().toUpperCase();
        if (!List.of("ALL", "UPCOMING", "ONGOING", "COMPLETED", "CANCELLED").contains(normalizedFilter)) {
            normalizedFilter = "ALL";
        }
        LocalDateTime now = LocalDateTime.now(clock);
        return mapPage(eventRepository.findHistoryPage(
                now.toLocalDate(), now.toLocalTime(), TextNormalizer.nullable(search),
                normalizedFilter, organizerId, pageable
        ), principal);
    }

    @Transactional(readOnly = true)
    public EventResponse findConfirmedById(Long id) {
        return findConfirmedById(id, null);
    }

    @Transactional(readOnly = true)
    public EventResponse findConfirmedById(Long id, AppUserPrincipal principal) {
        Event event = findDetailed(id);
        if (event.getStatus() != EventStatus.CONFIRMED) {
            throw eventNotFound(id);
        }
        return toResponses(List.of(event), principal).getFirst();
    }

    @Transactional
    public EventResponse cancel(Long id, AppUserPrincipal principal) {
        Event event = eventRepository.findByIdForUpdate(id)
                .orElseThrow(() -> eventNotFound(id));

        ReservationRequest reservation = event.getReservationRequest();
        boolean admin = principal.role() == Role.ADMIN;
        boolean organizer = reservation.getOrganizer().getId().equals(principal.id());

        if (!admin && !organizer) {
            throw BusinessException.of(
                    ErrorCode.FORBIDDEN_OPERATION,
                    "Seul l'organisateur ou un administrateur peut annuler cet événement"
            );
        }

        if (event.getStatus() != EventStatus.CONFIRMED) {
            throw BusinessException.of(
                    ErrorCode.EVENT_CANCELLATION_NOT_ALLOWED,
                    "L'événement est déjà annulé"
            );
        }

        LocalDateTime now = LocalDateTime.now(clock);
        if (EventTemporalStatus.of(event, clock) == EventTemporalStatus.COMPLETED) {
            throw BusinessException.of(
                    ErrorCode.EVENT_ALREADY_COMPLETED,
                    "Un événement terminé ne peut pas être annulé"
            );
        }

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
        List<User> participants = participationRepository.findDistinctMembersByEventId(event.getId());
        if (admin) {
            notificationService.eventCancelledByAdmin(event, principal.id(), participants);
        } else {
            List<User> activeAdministrators = userRepository
                    .findAllByRoleAndEnabledTrueOrderByLastNameAscFirstNameAsc(Role.ADMIN);
            long participantCount = participationRepository
                    .countDistinctMemberEmailsByEventIdExcludingMemberId(
                            event.getId(), reservation.getOrganizer().getId()
                    );
            notificationService.eventCancelledByOrganizer(
                    event, principal.id(), activeAdministrators, participants, participantCount
            );
        }
        return EventMapper.toResponse(event, clock);
    }

    private Event findDetailed(Long id) {
        return eventRepository.findDetailedById(id)
                .orElseThrow(() -> eventNotFound(id));
    }

    private List<EventResponse> toResponses(List<Event> events, AppUserPrincipal principal) {
        if (events.isEmpty()) return List.of();
        Map<Long, List<EventParticipantPreviewRow>> participantsByEvent = participationRepository
                .findPreviewRowsByEventIds(events.stream().map(Event::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(EventParticipantPreviewRow::eventId));

        return events.stream().map(event -> {
            List<EventParticipantPreviewRow> participants = participantsByEvent
                    .getOrDefault(event.getId(), List.of());
            boolean canViewNames = principal != null && (principal.role() == Role.ADMIN
                    || event.getReservationRequest().getOrganizer().getId().equals(principal.id()));
            List<ParticipantPreviewResponse> preview = canViewNames
                    ? participants.stream().limit(3)
                            .map(row -> new ParticipantPreviewResponse(row.memberId(), row.fullName()))
                            .toList()
                    : null;
            return EventMapper.toResponse(event, clock, participants.size(), preview);
        }).toList();
    }

    private Page<EventResponse> mapPage(Page<Event> page, AppUserPrincipal principal) {
        return new PageImpl<>(
                toResponses(page.getContent(), principal),
                page.getPageable(),
                page.getTotalElements()
        );
    }

    private BusinessException eventNotFound(Long id) {
        return BusinessException.of(
                ErrorCode.EVENT_NOT_FOUND,
                "Événement introuvable avec l'identifiant " + id
        );
    }
}

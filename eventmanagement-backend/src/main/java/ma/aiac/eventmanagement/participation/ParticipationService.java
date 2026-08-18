package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.event.EventRepository;
import ma.aiac.eventmanagement.event.EventStatus;
import ma.aiac.eventmanagement.event.EventTemporalStatus;
import ma.aiac.eventmanagement.participation.dto.ParticipationResponse;
import ma.aiac.eventmanagement.participation.dto.EventParticipantResponse;
import ma.aiac.eventmanagement.participation.dto.EventParticipantsResponse;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.time.Clock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Service
public class ParticipationService {

    private final ParticipationRepository participationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final Clock clock;
    private final NotificationService notificationService;

    public ParticipationService(
            ParticipationRepository participationRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            Clock clock,
            NotificationService notificationService
    ) {
        this.participationRepository = participationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.clock = clock;
        this.notificationService = notificationService;
    }

    @Transactional
    public ParticipationResponse participate(Long eventId, Long memberId) {
        Event event = eventRepository.findDetailedById(eventId)
                .filter(candidate -> candidate.getStatus() == EventStatus.CONFIRMED)
                .orElseThrow(() -> eventNotFound(eventId));

        if (EventTemporalStatus.of(event, clock) != EventTemporalStatus.UPCOMING) {
            throw BusinessException.of(
                    ErrorCode.EVENT_REGISTRATION_CLOSED,
                    "Les inscriptions à cet événement sont clôturées"
            );
        }
        User member = userRepository.findById(memberId)
                .orElseThrow(() -> BusinessException.of(
                        ErrorCode.USER_NOT_FOUND,
                        "Utilisateur authentifié introuvable"
                ));

        if (event.getReservationRequest().getOrganizer().getId().equals(member.getId())) {
            throw BusinessException.of(
                    ErrorCode.EVENT_ORGANIZER_CANNOT_PARTICIPATE,
                    "Vous ne pouvez pas participer à un événement que vous organisez"
            );
        }

        if (participationRepository.existsByEventIdAndMemberId(eventId, memberId)) {
            throw BusinessException.of(
                    ErrorCode.PARTICIPATION_ALREADY_EXISTS,
                    "Vous participez déjà à cet événement"
            );
        }

        Participation participation = new Participation(event, member);
        Participation savedParticipation = participationRepository.save(participation);
        long participantCount = participationRepository.countByEventId(eventId);
        notificationService.participationRegistered(event, member, participantCount);
        return ParticipationMapper.toResponse(savedParticipation);
    }

    @Transactional(readOnly = true)
    public List<ParticipationResponse> findMine(Long memberId) {
        return participationRepository.findAllByMemberIdOrderByCreatedAtDesc(memberId).stream()
                .map(ParticipationMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<ParticipationResponse> findMine(Long memberId, Pageable pageable) {
        return participationRepository.findAllByMemberId(memberId, pageable)
                .map(ParticipationMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public List<ParticipationResponse> findAll() {
        return participationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ParticipationMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<ParticipationResponse> findPage(Pageable pageable) {
        return participationRepository.findAllBy(pageable).map(ParticipationMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public EventParticipantsResponse findEventParticipants(
            Long eventId,
            AppUserPrincipal currentUser
    ) {
        Event event = eventRepository.findDetailedById(eventId)
                .orElseThrow(() -> eventNotFound(eventId));

        if (!canViewParticipants(event, currentUser)) {
            throw BusinessException.of(
                    ErrorCode.EVENT_PARTICIPANTS_ACCESS_DENIED,
                    "Vous n’êtes pas autorisé à consulter les inscrits à cet événement"
            );
        }

        List<EventParticipantResponse> participants = participationRepository
                .findAllByEventIdOrderByCreatedAtAsc(eventId)
                .stream()
                .map(participation -> new EventParticipantResponse(
                        participation.getId(),
                        participation.getMember().getId(),
                        participation.getMember().getFullName(),
                        participation.getMember().getEmail(),
                        participation.getMember().getRequesterType(),
                        participation.getCreatedAt()
                ))
                .toList();

        return new EventParticipantsResponse(
                event.getId(),
                event.getTitle(),
                event.getReservationRequest().getOrganizer().getId(),
                participants.size(),
                participants
        );
    }

    boolean canViewParticipants(Event event, AppUserPrincipal currentUser) {
        return currentUser.role() == Role.ADMIN
                || event.getReservationRequest().getOrganizer().getId().equals(currentUser.id());
    }

    private BusinessException eventNotFound(Long eventId) {
        return BusinessException.of(
                ErrorCode.EVENT_NOT_FOUND,
                "Événement confirmé introuvable avec l'identifiant " + eventId
        );
    }
}

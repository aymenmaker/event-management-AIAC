package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.event.Event;
import ma.aiac.eventmanagement.event.EventRepository;
import ma.aiac.eventmanagement.event.EventStatus;
import ma.aiac.eventmanagement.participation.dto.ParticipationResponse;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ParticipationService {

    private final ParticipationRepository participationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public ParticipationService(
            ParticipationRepository participationRepository,
            EventRepository eventRepository,
            UserRepository userRepository
    ) {
        this.participationRepository = participationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ParticipationResponse participate(Long eventId, Long memberId) {
        User member = userRepository.findById(memberId)
                .orElseThrow(() -> BusinessException.of(
                        ErrorCode.USER_NOT_FOUND,
                        "Utilisateur authentifié introuvable"
                ));
        Event event = eventRepository.findDetailedById(eventId)
                .filter(candidate -> candidate.getStatus() == EventStatus.CONFIRMED)
                .orElseThrow(() -> eventNotFound(eventId));

        if (participationRepository.existsByEventIdAndMemberId(eventId, memberId)) {
            throw BusinessException.of(
                    ErrorCode.PARTICIPATION_ALREADY_EXISTS,
                    "Vous participez déjà à cet événement"
            );
        }

        Participation participation = new Participation(event, member);
        return ParticipationMapper.toResponse(participationRepository.save(participation));
    }

    @Transactional(readOnly = true)
    public List<ParticipationResponse> findMine(Long memberId) {
        return participationRepository.findAllByMemberIdOrderByCreatedAtDesc(memberId).stream()
                .map(ParticipationMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ParticipationResponse> findAll() {
        return participationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ParticipationMapper::toResponse)
                .toList();
    }

    private BusinessException eventNotFound(Long eventId) {
        return BusinessException.of(
                ErrorCode.EVENT_NOT_FOUND,
                "Événement confirmé introuvable avec l'identifiant " + eventId
        );
    }
}

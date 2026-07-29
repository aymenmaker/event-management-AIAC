package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.event.EventService;
import ma.aiac.eventmanagement.reservation.dto.ReservationCreateRequest;
import ma.aiac.eventmanagement.reservation.dto.ReservationDecisionRequest;
import ma.aiac.eventmanagement.reservation.dto.ReservationResponse;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;
    private final RoomRepository roomRepository;
    private final ReservationPolicy reservationPolicy;
    private final EventService eventService;
    private final NotificationService notificationService;

    public ReservationService(
            ReservationRepository reservationRepository,
            UserRepository userRepository,
            RoomRepository roomRepository,
            ReservationPolicy reservationPolicy,
            EventService eventService,
            NotificationService notificationService
    ) {
        this.reservationRepository = reservationRepository;
        this.userRepository = userRepository;
        this.roomRepository = roomRepository;
        this.reservationPolicy = reservationPolicy;
        this.eventService = eventService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ReservationResponse create(ReservationCreateRequest request, Long organizerId) {
        reservationPolicy.validateCreation(request);

        User organizer = userRepository.findById(organizerId)
                .orElseThrow(() -> BusinessException.of(
                        ErrorCode.USER_NOT_FOUND,
                        "Utilisateur authentifié introuvable"
                ));
        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> roomNotFound(request.roomId()));

        if (!room.isActive()) {
            throw BusinessException.of(
                    ErrorCode.ROOM_INACTIVE,
                    "La salle " + room.getNumber() + " est inactive"
            );
        }
        ensureNoApprovedConflict(room.getId(), request);

        ReservationRequest reservation = new ReservationRequest(
                reservationPolicy.normalizeTitle(request.eventTitle(), request.eventDescription()),
                TextNormalizer.required(request.eventDescription()),
                request.requestedDate(),
                request.startTime(),
                request.endTime(),
                organizer,
                room
        );
        ReservationRequest saved = reservationRepository.save(reservation);
        notificationService.reservationCreated(saved);
        return ReservationMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> findMine(Long organizerId) {
        return reservationRepository.findAllByOrganizerIdOrderByCreatedAtDesc(organizerId).stream()
                .map(ReservationMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> findAll() {
        return reservationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ReservationMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReservationResponse findById(Long id) {
        return ReservationMapper.toResponse(findDetailed(id));
    }

    @Transactional
    public ReservationResponse decide(Long id, ReservationDecisionRequest request) {
        validateDecision(request.status());
        ReservationRequest reservation = reservationRepository.findByIdForUpdate(id)
                .orElseThrow(() -> reservationNotFound(id));

        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw BusinessException.of(
                    ErrorCode.RESERVATION_ALREADY_PROCESSED,
                    "Cette demande a déjà été traitée"
            );
        }

        if (request.status() == ReservationStatus.APPROVED) {
            reservationPolicy.validateApproval(reservation);
            lockRoomAndCheckConflict(reservation);
            reservation.approve();
            eventService.createFromApprovedReservation(reservation);
        } else {
            reservation.reject();
        }

        notificationService.reservationDecided(reservation);
        return ReservationMapper.toResponse(reservation);
    }

    private void lockRoomAndCheckConflict(ReservationRequest reservation) {
        Room lockedRoom = roomRepository.findByIdForUpdate(reservation.getRoom().getId())
                .orElseThrow(() -> roomNotFound(reservation.getRoom().getId()));
        if (!lockedRoom.isActive()) {
            throw BusinessException.of(
                    ErrorCode.ROOM_INACTIVE,
                    "La salle " + lockedRoom.getNumber() + " est inactive"
            );
        }

        if (reservationRepository.existsApprovedConflict(
                reservation.getRoom().getId(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime()
        )) {
            throw conflict();
        }
    }

    private void ensureNoApprovedConflict(Long roomId, ReservationCreateRequest request) {
        if (reservationRepository.existsApprovedConflict(
                roomId,
                request.requestedDate(),
                request.startTime(),
                request.endTime()
        )) {
            throw conflict();
        }
    }

    private void validateDecision(ReservationStatus status) {
        if (status != ReservationStatus.APPROVED && status != ReservationStatus.REJECTED) {
            throw BusinessException.of(
                    ErrorCode.INVALID_RESERVATION_DECISION,
                    "La décision doit être APPROVED ou REJECTED"
            );
        }
    }

    private ReservationRequest findDetailed(Long id) {
        return reservationRepository.findDetailedById(id)
                .orElseThrow(() -> reservationNotFound(id));
    }

    private BusinessException reservationNotFound(Long id) {
        return BusinessException.of(
                ErrorCode.RESERVATION_NOT_FOUND,
                "Demande de réservation introuvable avec l'identifiant " + id
        );
    }

    private BusinessException roomNotFound(Long id) {
        return BusinessException.of(
                ErrorCode.ROOM_NOT_FOUND,
                "Salle introuvable avec l'identifiant " + id
        );
    }

    private BusinessException conflict() {
        return BusinessException.of(
                ErrorCode.RESERVATION_CONFLICT,
                "La salle est déjà réservée sur ce créneau"
        );
    }
}

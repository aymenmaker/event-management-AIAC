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
import ma.aiac.eventmanagement.room.RoomType;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;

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
        String requestedRoomType = normalizeRoomType(request.requestedRoomType());
        if (roomRepository.findAllByActiveTrueAndTypeIgnoreCaseOrderByNumberAsc(requestedRoomType).isEmpty()) {
            throw BusinessException.of(ErrorCode.ROOM_NOT_FOUND,
                    "Aucune salle active ne correspond au type demandé");
        }

        ReservationRequest reservation = new ReservationRequest(
                reservationPolicy.normalizeTitle(request.eventTitle(), request.eventDescription()),
                TextNormalizer.required(request.eventDescription()),
                request.requestedDate(),
                request.startTime(),
                request.endTime(),
                organizer,
                requestedRoomType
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
    public Page<ReservationResponse> findMine(Long organizerId, Pageable pageable) {
        return reservationRepository.findAllByOrganizerId(organizerId, pageable)
                .map(ReservationMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> findAll() {
        return reservationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ReservationMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> findPage(
            Pageable pageable,
            ReservationStatus status,
            String search,
            LocalDate requestedDate
    ) {
        return reservationRepository.findPage(
                status,
                requestedDate,
                TextNormalizer.nullable(search),
                pageable
        ).map(ReservationMapper::toResponse);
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
            Room room = lockRoomAndCheckConflict(reservation, request.roomId());
            reservation.approve(room);
            eventService.createFromApprovedReservation(reservation);
        } else {
            String reason = TextNormalizer.nullable(request.rejectionReason());
            if (reason == null || reason.isBlank()) {
                throw BusinessException.of(ErrorCode.REJECTION_REASON_REQUIRED,
                        "Le motif du refus est obligatoire");
            }
            reservation.reject(reason);
        }

        notificationService.reservationDecided(reservation);
        return ReservationMapper.toResponse(reservation);
    }

    private Room lockRoomAndCheckConflict(ReservationRequest reservation, Long roomId) {
        if (roomId == null) {
            throw BusinessException.of(ErrorCode.ROOM_REQUIRED_FOR_APPROVAL,
                    "Une salle doit être sélectionnée pour approuver la demande");
        }
        Room lockedRoom = roomRepository.findByIdForUpdate(roomId)
                .orElseThrow(() -> roomNotFound(roomId));
        if (!lockedRoom.isActive()) {
            throw BusinessException.of(
                    ErrorCode.ROOM_INACTIVE,
                    "La salle " + lockedRoom.getNumber() + " est inactive"
            );
        }
        if (!lockedRoom.getType().equalsIgnoreCase(reservation.getRequestedRoomType())) {
            throw BusinessException.of(ErrorCode.ROOM_TYPE_MISMATCH,
                    "La salle choisie ne correspond pas au type demandé");
        }

        if (reservationRepository.existsApprovedConflict(
                lockedRoom.getId(),
                reservation.getRequestedDate(),
                reservation.getStartTime(),
                reservation.getEndTime()
        )) {
            throw conflict();
        }
        return lockedRoom;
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
                ErrorCode.ROOM_NOT_AVAILABLE,
                "La salle est déjà réservée sur ce créneau"
        );
    }

    private String normalizeRoomType(String value) {
        try {
            return RoomType.parse(value).label();
        } catch (IllegalArgumentException exception) {
            throw BusinessException.of(ErrorCode.ROOM_TYPE_INVALID, exception.getMessage());
        }
    }
}

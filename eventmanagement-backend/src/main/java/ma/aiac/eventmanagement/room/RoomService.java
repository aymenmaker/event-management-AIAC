package ma.aiac.eventmanagement.room;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.room.dto.RoomResponse;
import ma.aiac.eventmanagement.room.dto.RoomUpsertRequest;
import ma.aiac.eventmanagement.room.dto.RoomTypeOption;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Locale;
import java.util.Arrays;

@Service
public class RoomService {

    private final RoomRepository roomRepository;

    public RoomService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> findAll() {
        return roomRepository.findAllByOrderByNumberAsc().stream()
                .map(RoomMapper::toResponse)
                .toList();
    }

    /** Jeu de données léger du menu admin : uniquement les salles actives, triées en base. */
    @Transactional(readOnly = true)
    public List<RoomResponse> findActiveMenuRooms() {
        return roomRepository.findAllByActiveTrueOrderByTypeAscNumberAsc().stream()
                .map(RoomMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<RoomResponse> findPage(
            Pageable pageable,
            String search,
            String type,
            Boolean active
    ) {
        String normalizedSearch = TextNormalizer.nullable(search);
        String normalizedType = type == null || type.isBlank() ? null : normalizeType(type);
        return roomRepository.findPage(normalizedSearch, normalizedType, active, pageable)
                .map(RoomMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public List<RoomTypeOption> findActiveTypes() {
        return roomRepository.findActiveRoomTypes().stream()
                .map(this::parseKnownType)
                .flatMap(java.util.Optional::stream)
                .distinct()
                .map(RoomTypeOption::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RoomTypeOption> findAllowedTypes() {
        return Arrays.stream(RoomType.values()).map(RoomTypeOption::from).toList();
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> findActiveByType(String type) {
        return roomRepository.findAllByActiveTrueAndTypeIgnoreCaseOrderByNumberAsc(TextNormalizer.required(type))
                .stream().map(RoomMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse findById(Long id) {
        return RoomMapper.toResponse(getRequired(id));
    }

    @Transactional
    public RoomResponse create(RoomUpsertRequest request) {
        String number = normalizeNumber(request.number());
        ensureNumberAvailable(number, null);

        Room room = new Room(
                number,
                normalizeType(request.type()),
                request.capacity(),
                TextNormalizer.nullable(request.equipment()),
                TextNormalizer.required(request.location()),
                request.active() == null || request.active()
        );
        return RoomMapper.toResponse(roomRepository.save(room));
    }

    @Transactional
    public RoomResponse update(Long id, RoomUpsertRequest request) {
        Room room = getRequired(id);
        String number = normalizeNumber(request.number());
        ensureNumberAvailable(number, id);

        room.update(
                number,
                request.type().trim().equalsIgnoreCase(room.getType())
                        ? room.getType() : normalizeType(request.type()),
                request.capacity(),
                TextNormalizer.nullable(request.equipment()),
                TextNormalizer.required(request.location()),
                request.active() == null ? room.isActive() : request.active()
        );
        return RoomMapper.toResponse(room);
    }

    @Transactional
    public void delete(Long id) {
        getRequired(id).deactivate();
    }

    private Room getRequired(Long id) {
        return roomRepository.findById(id)
                .orElseThrow(() -> notFound(id));
    }

    private BusinessException notFound(Long id) {
        return BusinessException.of(
                ErrorCode.ROOM_NOT_FOUND,
                "Salle introuvable avec l'identifiant " + id
        );
    }

    private void ensureNumberAvailable(String number, Long excludedId) {
        boolean exists = excludedId == null
                ? roomRepository.existsByNumberIgnoreCase(number)
                : roomRepository.existsByNumberIgnoreCaseAndIdNot(number, excludedId);
        if (exists) {
            throw BusinessException.of(
                    ErrorCode.ROOM_NUMBER_ALREADY_EXISTS,
                    "Une salle existe déjà avec le numéro " + number
            );
        }
    }

    private String normalizeNumber(String number) {
        return TextNormalizer.required(number).toUpperCase(Locale.ROOT);
    }

    private String normalizeType(String value) {
        try {
            return RoomType.parse(value).label();
        } catch (IllegalArgumentException exception) {
            throw BusinessException.of(ErrorCode.ROOM_TYPE_INVALID, exception.getMessage());
        }
    }

    private java.util.Optional<RoomType> parseKnownType(String value) {
        try {
            return java.util.Optional.of(RoomType.parse(value));
        } catch (IllegalArgumentException ignored) {
            return java.util.Optional.empty();
        }
    }
}

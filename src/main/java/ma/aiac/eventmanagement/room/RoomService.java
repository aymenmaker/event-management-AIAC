package ma.aiac.eventmanagement.room;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.util.TextNormalizer;
import ma.aiac.eventmanagement.room.dto.RoomResponse;
import ma.aiac.eventmanagement.room.dto.RoomUpsertRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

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
                TextNormalizer.required(request.type()),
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
                TextNormalizer.required(request.type()),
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
}

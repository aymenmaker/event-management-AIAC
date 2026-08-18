package ma.aiac.eventmanagement.room;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.event.EventRepository;
import ma.aiac.eventmanagement.event.EventStatus;
import ma.aiac.eventmanagement.reservation.ReservationRepository;
import ma.aiac.eventmanagement.reservation.ReservationStatus;
import ma.aiac.eventmanagement.room.dto.RoomAvailabilityResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class RoomAvailabilityService {

    private final RoomRepository roomRepository;
    private final ReservationRepository reservationRepository;
    private final EventRepository eventRepository;

    public RoomAvailabilityService(
            RoomRepository roomRepository,
            ReservationRepository reservationRepository,
            EventRepository eventRepository
    ) {
        this.roomRepository = roomRepository;
        this.reservationRepository = reservationRepository;
        this.eventRepository = eventRepository;
    }

    @Transactional(readOnly = true)
    public RoomAvailabilityResponse getAvailability(Long roomId, LocalDate date) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> BusinessException.of(
                        ErrorCode.ROOM_NOT_FOUND,
                        "Salle introuvable avec l'identifiant " + roomId
                ));

        Map<String, RoomAvailabilityResponse.OccupiedSlotResponse> slots = new LinkedHashMap<>();

        eventRepository
                .findAllByReservationRequestRoomIdAndReservationRequestRequestedDateAndStatusOrderByReservationRequestStartTimeAsc(
                        roomId,
                        date,
                        EventStatus.CONFIRMED
                )
                .forEach(event -> {
                    var reservation = event.getReservationRequest();
                    slots.put(
                            slotKey(reservation.getStartTime(), reservation.getEndTime()),
                            new RoomAvailabilityResponse.OccupiedSlotResponse(
                                    reservation.getStartTime(),
                                    reservation.getEndTime(),
                                    "EVENT",
                                    event.getId(),
                                    event.getTitle()
                            )
                    );
                });

        reservationRepository
                .findAllByRoomIdAndRequestedDateAndStatusOrderByStartTimeAsc(
                        roomId,
                        date,
                        ReservationStatus.APPROVED
                )
                .forEach(reservation -> slots.putIfAbsent(
                        slotKey(reservation.getStartTime(), reservation.getEndTime()),
                        new RoomAvailabilityResponse.OccupiedSlotResponse(
                                reservation.getStartTime(),
                                reservation.getEndTime(),
                                "RESERVATION",
                                reservation.getId(),
                                reservation.getEventTitle()
                        )
                ));

        var orderedSlots = slots.values().stream()
                .sorted(Comparator.comparing(RoomAvailabilityResponse.OccupiedSlotResponse::startTime))
                .toList();

        return new RoomAvailabilityResponse(room.getId(), room.getNumber(), date, orderedSlots);
    }

    private String slotKey(LocalTime startTime, LocalTime endTime) {
        return startTime + "-" + endTime;
    }
}

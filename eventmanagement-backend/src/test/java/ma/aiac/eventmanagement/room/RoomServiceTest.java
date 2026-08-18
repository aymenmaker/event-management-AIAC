package ma.aiac.eventmanagement.room;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RoomServiceTest {
    @Test
    void activeTypesAreKnownUniqueOptionsWithoutRoomNumbers() {
        RoomRepository repository = mock(RoomRepository.class);
        when(repository.findActiveRoomTypes()).thenReturn(List.of(
                "Salle informatique", "SALLE_INFORMATIQUE", "Salle de simulation", "Type historique"));

        var options = new RoomService(repository).findActiveTypes();

        assertEquals(List.of("SALLE_INFORMATIQUE", "SALLE_SIMULATION"),
                options.stream().map(option -> option.value()).toList());
        assertEquals(2, options.size());
    }

    @Test
    void catalogContainsAllAuthorizedTypes() {
        var options = new RoomService(mock(RoomRepository.class)).findAllowedTypes();
        assertEquals(10, options.size());
        assertEquals(10, options.stream().map(option -> option.value()).distinct().count());
    }
}

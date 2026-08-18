package ma.aiac.eventmanagement.reservation;

import ma.aiac.eventmanagement.common.mail.NotificationService;
import ma.aiac.eventmanagement.event.EventService;
import ma.aiac.eventmanagement.reservation.dto.ReservationCreateRequest;
import ma.aiac.eventmanagement.room.Room;
import ma.aiac.eventmanagement.room.RoomRepository;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.User;
import ma.aiac.eventmanagement.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationInactiveRoomTest {
    @Mock ReservationRepository reservations; @Mock UserRepository users; @Mock RoomRepository rooms;
    @Mock ReservationPolicy policy; @Mock EventService events; @Mock NotificationService notifications;
    ReservationService service;

    @BeforeEach void setUp(){
        service=new ReservationService(reservations,users,rooms,policy,events,notifications);
        User user=new User("Nadia","Bennani","nadia@aiac.ma","encoded",Role.MEMBER,true);
        ReflectionTestUtils.setField(user,"id",1L); when(users.findById(1L)).thenReturn(Optional.of(user));
    }

    @Test void pendingRequestIsCreatedWithoutExactRoom(){
        when(rooms.findAllByActiveTrueAndTypeIgnoreCaseOrderByNumberAsc("Salle informatique"))
                .thenReturn(List.of(new Room("C303","Salle informatique",30,null,"Bloc C",true)));
        when(reservations.save(any())).thenAnswer(i->i.getArgument(0));
        var response=service.create(request(),1L);
        assertNull(response.roomId()); assertEquals("Salle informatique",response.requestedRoomType());
        verify(rooms,never()).findById(any()); verify(notifications).reservationCreated(any());
    }

    private ReservationCreateRequest request(){return new ReservationCreateRequest("Atelier","Atelier AIAC",
            LocalDate.now().plusDays(2),LocalTime.of(10,0),LocalTime.of(11,0),"Salle informatique");}
}

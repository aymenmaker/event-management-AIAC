package ma.aiac.eventmanagement.room;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findAllByOrderByNumberAsc();

    List<Room> findAllByActiveTrueOrderByTypeAscNumberAsc();

    List<Room> findAllByActiveTrueAndTypeIgnoreCaseOrderByNumberAsc(String type);

    @Query("""
            select room from Room room
            where (:search is null
                   or lower(room.number) like lower(concat('%', :search, '%'))
                   or lower(room.type) like lower(concat('%', :search, '%'))
                   or lower(room.location) like lower(concat('%', :search, '%')))
              and (:type is null or lower(room.type) = lower(:type))
              and (:active is null or room.active = :active)
            """)
    Page<Room> findPage(
            @Param("search") String search,
            @Param("type") String type,
            @Param("active") Boolean active,
            Pageable pageable
    );

    long countByActiveTrue();

    @Query("select distinct room.type from Room room where room.active = true order by room.type")
    List<String> findActiveRoomTypes();

    boolean existsByNumberIgnoreCase(String number);

    boolean existsByNumberIgnoreCaseAndIdNot(String number, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select room from Room room where room.id = :id")
    Optional<Room> findByIdForUpdate(@Param("id") Long id);
}

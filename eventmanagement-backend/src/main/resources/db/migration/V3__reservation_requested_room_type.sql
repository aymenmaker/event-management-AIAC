ALTER TABLE reservation_requests
    ADD COLUMN requested_room_type VARCHAR(100) NULL AFTER end_time,
    ADD COLUMN admin_message VARCHAR(2000) NULL AFTER room_id;

UPDATE reservation_requests reservation
INNER JOIN rooms room ON room.id = reservation.room_id
SET reservation.requested_room_type = room.room_type
WHERE reservation.requested_room_type IS NULL;

ALTER TABLE reservation_requests
    MODIFY requested_room_type VARCHAR(100) NOT NULL,
    MODIFY room_id BIGINT NULL;

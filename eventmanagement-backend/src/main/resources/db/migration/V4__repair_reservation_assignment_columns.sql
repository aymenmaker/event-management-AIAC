-- Corrective migration for installations where the reservation assignment fields
-- were not created by an earlier migration. Every operation preserves existing data.

SET @admin_message_exists = (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'reservation_requests'
      AND column_name = 'admin_message'
);
SET @admin_message_sql = IF(
    @admin_message_exists = 0,
    'ALTER TABLE reservation_requests ADD COLUMN admin_message VARCHAR(2000) NULL AFTER room_id',
    'SELECT 1'
);
PREPARE admin_message_statement FROM @admin_message_sql;
EXECUTE admin_message_statement;
DEALLOCATE PREPARE admin_message_statement;

SET @requested_room_type_exists = (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'reservation_requests'
      AND column_name = 'requested_room_type'
);
SET @requested_room_type_sql = IF(
    @requested_room_type_exists = 0,
    'ALTER TABLE reservation_requests ADD COLUMN requested_room_type VARCHAR(100) NULL AFTER end_time',
    'SELECT 1'
);
PREPARE requested_room_type_statement FROM @requested_room_type_sql;
EXECUTE requested_room_type_statement;
DEALLOCATE PREPARE requested_room_type_statement;

-- Keep historical rows valid and allow PENDING/REJECTED requests without an assigned room.
-- MODIFY COLUMN does not remove the existing foreign key or room/date/status index.
ALTER TABLE reservation_requests
    MODIFY COLUMN requested_room_type VARCHAR(100) NULL,
    MODIFY COLUMN room_id BIGINT NULL,
    MODIFY COLUMN admin_message VARCHAR(2000) NULL;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
) ENGINE = InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rooms (
    id BIGINT NOT NULL AUTO_INCREMENT,
    number VARCHAR(50) NOT NULL,
    room_type VARCHAR(100) NOT NULL,
    capacity INT NOT NULL,
    equipment VARCHAR(1000),
    location VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_rooms PRIMARY KEY (id),
    CONSTRAINT uk_rooms_number UNIQUE (number)
) ENGINE = InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservation_requests (
    id BIGINT NOT NULL AUTO_INCREMENT,
    event_title VARCHAR(255),
    event_description VARCHAR(2000) NOT NULL,
    requested_date DATE NOT NULL,
    start_time TIME(6) NOT NULL,
    end_time TIME(6) NOT NULL,
    status VARCHAR(20) NOT NULL,
    organizer_id BIGINT NOT NULL,
    room_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_reservation_requests PRIMARY KEY (id),
    CONSTRAINT fk_reservation_organizer FOREIGN KEY (organizer_id) REFERENCES users (id),
    CONSTRAINT fk_reservation_room FOREIGN KEY (room_id) REFERENCES rooms (id),
    INDEX idx_reservation_room_date_status (room_id, requested_date, status),
    INDEX idx_reservation_organizer_created (organizer_id, created_at)
) ENGINE = InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    status VARCHAR(20) NOT NULL,
    reservation_request_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    cancelled_at DATETIME(6),
    CONSTRAINT pk_events PRIMARY KEY (id),
    CONSTRAINT uk_event_reservation UNIQUE (reservation_request_id),
    CONSTRAINT fk_event_reservation FOREIGN KEY (reservation_request_id) REFERENCES reservation_requests (id),
    INDEX idx_event_status (status)
) ENGINE = InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS participations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    event_id BIGINT NOT NULL,
    member_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_participations PRIMARY KEY (id),
    CONSTRAINT uk_participation_event_member UNIQUE (event_id, member_id),
    CONSTRAINT fk_participation_event FOREIGN KEY (event_id) REFERENCES events (id),
    CONSTRAINT fk_participation_member FOREIGN KEY (member_id) REFERENCES users (id),
    INDEX idx_participation_member_created (member_id, created_at)
) ENGINE = InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

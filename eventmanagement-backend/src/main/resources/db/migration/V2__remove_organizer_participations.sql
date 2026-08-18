DELETE participation
FROM participations participation
INNER JOIN events event ON event.id = participation.event_id
INNER JOIN reservation_requests reservation_request
    ON reservation_request.id = event.reservation_request_id
WHERE participation.member_id = reservation_request.organizer_id;

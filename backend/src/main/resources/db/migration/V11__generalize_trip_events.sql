-- Generalize the existing history without copying or deleting its rows.
RENAME TABLE trip_member_events TO trip_events;
ALTER TABLE trip_events
    RENAME COLUMN member_id TO entity_id,
    RENAME COLUMN member_name TO entity_name,
    ADD COLUMN entity_type VARCHAR(32) NOT NULL DEFAULT 'MEMBER';
ALTER TABLE trip_events ALTER COLUMN entity_type DROP DEFAULT;
CREATE INDEX ix_trip_events_category_created
    ON trip_events (trip_id, entity_type, created_at, id);

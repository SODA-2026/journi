-- Preserved shared trips can continue without an owner.
ALTER TABLE trips MODIFY owner_id BIGINT UNSIGNED NULL;

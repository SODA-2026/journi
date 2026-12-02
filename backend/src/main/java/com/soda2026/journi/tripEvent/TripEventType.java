package com.soda2026.journi.tripEvent;


public enum TripEventType {
    MEMBER_JOINED(TripEventEntityType.MEMBER),
    MEMBER_LEFT(TripEventEntityType.MEMBER),
    MEMBER_REMOVED(TripEventEntityType.MEMBER),
    OWNER_DELETED(TripEventEntityType.MEMBER),
    OWNER_CLAIMED(TripEventEntityType.MEMBER),
    TRIP_CREATED(TripEventEntityType.TRIP),
    TRIP_UPDATED(TripEventEntityType.TRIP),
    TRIP_ARCHIVED(TripEventEntityType.TRIP),
    DESTINATION_ADDED(TripEventEntityType.DESTINATION),
    DESTINATION_UPDATED(TripEventEntityType.DESTINATION),
    DESTINATION_REMOVED(TripEventEntityType.DESTINATION),
    ACTIVITY_CREATED(TripEventEntityType.ACTIVITY),
    ACTIVITY_UPDATED(TripEventEntityType.ACTIVITY),
    ACTIVITY_DELETED(TripEventEntityType.ACTIVITY),
    NOTE_CREATED(TripEventEntityType.NOTE),
    NOTE_UPDATED(TripEventEntityType.NOTE),
    NOTE_DELETED(TripEventEntityType.NOTE);

    private final TripEventEntityType entityType;

    TripEventType(TripEventEntityType entityType) {
        this.entityType = entityType;
    }

    public TripEventEntityType getEntityType() {
        return entityType;
    }
}

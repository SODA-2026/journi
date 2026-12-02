package com.soda2026.journi.tripEvent;

import java.time.Instant;

public record TripEventResponse(Long id, TripEventType eventType,
                                TripEventEntityType entityType, Long entityId,
                                String entityName, Long actorId, String actorName,
                                Instant createdAt) {
    public static TripEventResponse from(TripEventModel event) {
        return new TripEventResponse(event.getId(), event.getEventType(), event.getEntityType(),
                event.getEntityId(), event.getEntityName(), event.getActorId(),
                event.getActorName(), event.getCreatedAt());
    }
}

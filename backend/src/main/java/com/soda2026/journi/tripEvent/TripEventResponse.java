package com.soda2026.journi.tripEvent;

import com.soda2026.journi.tripMember.TripMemberEventModel;
import com.soda2026.journi.tripMember.TripMemberEventType;
import java.time.Instant;

public record TripEventResponse(Long id, TripMemberEventType eventType,
                                TripEventEntityType entityType, Long entityId,
                                String entityName, Long actorId, String actorName,
                                Instant createdAt) {
    public static TripEventResponse from(TripMemberEventModel event) {
        return new TripEventResponse(event.getId(), event.getEventType(), event.getEntityType(),
                event.getEntityId(), event.getEntityName(), event.getActorId(),
                event.getActorName(), event.getCreatedAt());
    }
}

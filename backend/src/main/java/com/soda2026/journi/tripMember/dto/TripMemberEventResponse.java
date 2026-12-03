package com.soda2026.journi.tripMember.dto;

import com.soda2026.journi.tripEvent.TripEventModel;
import com.soda2026.journi.tripEvent.TripEventType;

import java.time.Instant;

public record TripMemberEventResponse(
        Long id,
        String memberName,
        Instant createdAt,
        TripEventType eventType,
        Long actorId,
        String actorName,
        Long memberId
) {
    public static TripMemberEventResponse from(TripEventModel event) {
        return new TripMemberEventResponse(
                event.getId(),
                event.getEntityName(),
                event.getCreatedAt(),
                event.getEventType(),
                event.getActorId(),
                event.getActorName(),
                event.getEntityId()
        );
    }
}

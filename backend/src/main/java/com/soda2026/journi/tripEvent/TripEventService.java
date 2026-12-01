package com.soda2026.journi.tripEvent;

import com.soda2026.journi.trip.TripAccessService;
import com.soda2026.journi.tripMember.TripMemberEventModel;
import com.soda2026.journi.tripMember.TripMemberEventType;
import com.soda2026.journi.tripMember.dto.TripMemberEventResponse;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Central entry point for trip history. Member events retain the KAN-111 storage format. */
@Service
public class TripEventService {
    private final EntityManager entityManager;
    private final TripAccessService tripAccessService;

    public TripEventService(EntityManager entityManager, TripAccessService tripAccessService) {
        this.entityManager = entityManager;
        this.tripAccessService = tripAccessService;
    }

    /** The caller must perform the change and record the event in the same transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void recordMemberEvent(Long tripId, Long memberId, String memberName,
                                  TripMemberEventType eventType, Long actorId, String actorName) {
        entityManager.persist(new TripMemberEventModel(
                tripId, memberId, memberName, eventType, actorId, actorName
        ));
    }

    @Transactional(readOnly = true)
    public List<TripMemberEventResponse> getMemberEvents(Long tripId, Long requesterId) {
        tripAccessService.requireTripOwnerOrMember(tripId, requesterId);
        return entityManager.createQuery("""
                select event from TripMemberEventModel event where event.tripId = :tripId
                order by event.createdAt desc, event.id desc
                """, TripMemberEventModel.class)
                .setParameter("tripId", tripId)
                .setMaxResults(50)
                .getResultList().stream()
                .map(TripMemberEventResponse::from)
                .toList();
    }
}

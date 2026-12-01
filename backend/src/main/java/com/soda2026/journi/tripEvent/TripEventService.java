package com.soda2026.journi.tripEvent;

import com.soda2026.journi.trip.TripAccessService;

import com.soda2026.journi.tripMember.dto.TripMemberEventResponse;
import com.soda2026.journi.user.UserModel;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Central entry point for trip history. All event categories share the same storage. */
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
                                  TripEventType eventType, Long actorId, String actorName) {
        if (eventType.getEntityType() != TripEventEntityType.MEMBER) {
            throw new IllegalArgumentException("Expected a member event");
        }
        recordEvent(tripId, memberId, memberName, eventType, actorId, actorName);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordEvent(Long tripId, Long entityId, String entityName,
                            TripEventType eventType, Long actorId, String actorName) {
        entityManager.persist(new TripEventModel(
                tripId, entityId, entityName, eventType, actorId, actorName
        ));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordEvent(Long tripId, Long entityId, String entityName,
                            TripEventType eventType, Long actorId) {
        var actor = entityManager.find(UserModel.class, actorId);
        if (actor == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Authenticated user not found");
        }
        recordEvent(tripId, entityId, entityName, eventType, actorId, actor.getName());
    }

    @Transactional(readOnly = true)
    public TripEventPage getEvents(Long tripId, Long requesterId,
                                   TripEventEntityType category, int page, int size) {
        tripAccessService.requireTripOwnerOrMember(tripId, requesterId);
        long offset = (long) page * size;
        if (page < 0 || size < 1 || size > 100 || offset > Integer.MAX_VALUE - 100L) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid pagination");
        }
        String where = " where event.tripId = :tripId";
        if (category != null) {
            where += " and event.entityType = :category";
        }
        var query = entityManager.createQuery("select event from TripEventModel event"
                + where + " order by event.createdAt desc, event.id desc", TripEventModel.class);
        query.setParameter("tripId", tripId);
        if (category != null) {
            query.setParameter("category", category);
        }
        var events = query.setFirstResult((int) offset).setMaxResults(size + 1).getResultList();
        return new TripEventPage(events.stream().limit(size).map(TripEventResponse::from).toList(),
                page, size, events.size() > size);
    }

    @Transactional(readOnly = true)
    public List<TripMemberEventResponse> getMemberEvents(Long tripId, Long requesterId) {
        tripAccessService.requireTripOwnerOrMember(tripId, requesterId);
        return entityManager.createQuery("""
                select event from TripEventModel event where event.tripId = :tripId
                and event.entityType = com.soda2026.journi.tripEvent.TripEventEntityType.MEMBER
                order by event.createdAt desc, event.id desc
                """, TripEventModel.class)
                .setParameter("tripId", tripId)
                .setMaxResults(50)
                .getResultList().stream()
                .map(TripMemberEventResponse::from)
                .toList();
    }
}

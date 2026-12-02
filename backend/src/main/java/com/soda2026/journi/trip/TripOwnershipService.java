package com.soda2026.journi.trip;

import com.soda2026.journi.tripEvent.TripEventType;

import com.soda2026.journi.tripEvent.TripEventModel;

import com.soda2026.journi.tripMember.*;
import com.soda2026.journi.user.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TripOwnershipService {
    private final UserRepository users;
    private final TripAccessService access;
    private final TripMemberRepository members;
    private final EntityManager entityManager;

    public TripOwnershipService(UserRepository users, TripAccessService access,
                                TripMemberRepository members, EntityManager entityManager) {
        this.users = users;
        this.access = access;
        this.members = members;
        this.entityManager = entityManager;
    }

    @Transactional
    public void claimOwnership(Long tripId, Long userId) {
        var user = users.findForUpdate(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
        TripModel trip = access.lockTrip(tripId);
        var membership = members.findById(new TripMemberId(tripId, userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a current participant may take ownership"));
        if (trip.getOwnerId() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Resan har redan en ägare.");
        }
        trip.setOwnerId(userId);
        // Owners are stored in trips.owner_id, not as an additional membership.
        members.delete(membership);
        entityManager.persist(new TripEventModel(tripId, userId, user.getName(),
                TripEventType.OWNER_CLAIMED, userId, user.getName()));
    }
}

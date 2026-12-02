 package com.soda2026.journi.tripMember;

import com.soda2026.journi.tripEvent.TripEventType;

 import com.soda2026.journi.trip.TripModel;
 import com.soda2026.journi.trip.TripAccessService;
 import com.soda2026.journi.tripEvent.TripEventService;
 import com.soda2026.journi.tripMember.dto.TripMemberResponse;
 import com.soda2026.journi.tripMember.dto.TripMembersResponse;
 import com.soda2026.journi.tripMember.dto.TripMemberEventResponse;
 import com.soda2026.journi.user.UserModel;
 import jakarta.persistence.EntityManager;
 import jakarta.validation.constraints.NotNull;
 import jakarta.validation.constraints.Positive;
 import org.springframework.http.HttpStatus;
 import org.springframework.stereotype.Service;
 import org.springframework.transaction.annotation.Transactional;
 import org.springframework.validation.annotation.Validated;
 import org.springframework.web.server.ResponseStatusException;

 import java.util.ArrayList;
 import java.util.List;
 import java.util.Objects;

 @Service
 @Validated
 public class TripMemberService {

     private final TripMemberRepository repository;
     private final EntityManager entityManager;
     private final TripAccessService tripAccessService;
     private final TripEventService tripEventService;

     public TripMemberService(TripMemberRepository repository, EntityManager entityManager, TripAccessService tripAccessService, TripEventService tripEventService) {
         this.repository = repository;
         this.entityManager = entityManager;
         this.tripAccessService = tripAccessService;
         this.tripEventService = tripEventService;
     }

     @Transactional(readOnly = true)
     public TripMembersResponse getMembers(
             @NotNull @Positive Long tripId,
             Long requesterId
     ) {
         tripAccessService.requireTripOwnerOrMember(tripId, requesterId);

         Long ownerId = getTrip(tripId).getOwnerId();
         var participants = new ArrayList<TripMemberResponse>();
         if (ownerId != null) {
             UserModel owner = entityManager.find(UserModel.class, ownerId);
             participants.add(new TripMemberResponse(tripId, ownerId, owner.getName()));
         }
         repository.findAllById_TripIdOrderById_UserIdAsc(tripId).stream()
                 .filter(member -> !Objects.equals(member.getId().getUserId(), ownerId))
                 .map(TripMemberResponse::from)
                 .forEach(participants::add);
         return new TripMembersResponse(List.copyOf(participants), participants.size());
     }

     @Transactional
     public void removeMember(
             @NotNull @Positive Long tripId,
             @NotNull @Positive Long userId,
             Long requesterId
     ) {
         tripAccessService.requireTripOwnerForUpdate(tripId, requesterId);
         TripModel trip = getTrip(tripId);
         requireNonOwnerMember(trip, userId);
         TripMemberModel member = getMember(tripId, userId);
         UserModel actor = entityManager.find(UserModel.class, requesterId);
         if (actor == null) {
             throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found");
         }
         tripEventService.recordMemberEvent(
                 tripId,
                 userId,
                 member.getUser().getName(),
                 TripEventType.MEMBER_REMOVED,
                 requesterId,
                 actor.getName()
         );
         repository.delete(member);
     }

     @Transactional
     public void leaveTrip(@NotNull @Positive Long tripId, Long requesterId) {
         TripModel lockedTrip = tripAccessService.lockTrip(tripId);
         tripAccessService.requireTripOwnerOrMember(tripId, requesterId);
         TripModel trip = getTrip(tripId);
         requireNonOwnerMember(trip, requesterId);
         TripMemberModel member = getMember(tripId, requesterId);
         tripEventService.recordMemberEvent(
                 tripId,
                 requesterId,
                 member.getUser().getName(),
                 TripEventType.MEMBER_LEFT,
                 requesterId,
                 member.getUser().getName()
         );
         repository.delete(member);
         repository.flush();
         if (lockedTrip.getOwnerId() == null && repository.countById_TripId(tripId) == 0) {
             entityManager.remove(lockedTrip);
         }
     }

     @Transactional(readOnly = true)
     public List<TripMemberEventResponse> getEvents(@NotNull @Positive Long tripId, Long requesterId) {
         return tripEventService.getMemberEvents(tripId, requesterId);
     }

     private TripModel getTrip(Long tripId) {
         TripModel trip = entityManager.find(TripModel.class, tripId);
         if (trip == null) {
             throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found");
         }
         return trip;
     }

     private TripMemberModel getMember(Long tripId, Long userId) {
         return repository.findById(new TripMemberId(tripId, userId))
                 .orElseThrow(() -> new ResponseStatusException(
                         HttpStatus.NOT_FOUND, "Trip member not found"
                 ));
     }

     private void requireNonOwnerMember(TripModel trip, Long userId) {
         if (Objects.equals(trip.getOwnerId(), userId)) {
             throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The trip owner cannot be removed");
         }
     }
 }

 /*
  * Owners and members may read the member list; only the owner may remove members.
  * Ownership is determined by trips.owner_id. The owner cannot be removed.
  * There is no role-change endpoint: transferring ownership is not supported.
  * New memberships are created by the invitation service after acceptance.
  * Participants may leave by deleting only their own membership; owners cannot leave.
  */

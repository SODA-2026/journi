package com.soda2026.journi.invitation;

import com.soda2026.journi.invitation.Dto.SentInvitationDto;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InvitationRepository extends JpaRepository<InvitationModel, Long> {

    Optional<InvitationModel> findByTrip_IdAndInvitee_Id(Long tripId, Long inviteeId);

    List<InvitationModel> findAllByInvitee_IdAndStatusOrderByCreatedAtDesc(Long inviteeId, InvitationStatus status);

    @Query("""
            select new com.soda2026.journi.invitation.Dto.SentInvitationDto(
                i.id, t.id, t.title, recipient.email, i.status,
                case when t.ownerId = recipient.id or membership.id.userId is not null then true else false end)
            from InvitationModel i
            join i.trip t
            join i.invitee recipient
            left join TripMemberModel membership on membership.id.tripId = t.id and membership.id.userId = recipient.id
            where i.inviter.id = :userId
            order by i.createdAt desc, i.id desc
            """)
    List<SentInvitationDto> findSentByUserId(@Param("userId") Long userId);

    @Query("select i.trip.id from InvitationModel i where i.id = :id")
    Optional<Long> findTripIdById(@Param("id") Long id);

    @org.springframework.data.jpa.repository.Modifying
    @Query("delete from InvitationModel i where i.trip.id = :tripId and i.status = com.soda2026.journi.invitation.InvitationStatus.PENDING")
    void deletePendingForTrip(@Param("tripId") Long tripId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from InvitationModel i where i.id = :id")
    Optional<InvitationModel> findForUpdate(@Param("id") Long id);
}

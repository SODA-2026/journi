package com.soda2026.journi.user;

import com.soda2026.journi.tripEvent.TripEventType;

import com.soda2026.journi.tripEvent.TripEventModel;

import com.soda2026.journi.invitation.InvitationRepository;
import com.soda2026.journi.trip.*;
import com.soda2026.journi.tripMember.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AccountDeletionService {
    private final UserRepository users;
    private final TripRepository trips;
    private final TripMemberRepository members;
    private final TripMemberService memberships;
    private final TripService tripService;
    private final InvitationRepository invitations;
    private final PasswordEncoder passwords;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher events;
    private final AccountDeletionNotifications notifications;

    public AccountDeletionService(UserRepository users, TripRepository trips,
            TripMemberRepository members, TripMemberService memberships, TripService tripService,
            InvitationRepository invitations, PasswordEncoder passwords, EntityManager entityManager,
            ApplicationEventPublisher events, AccountDeletionNotifications notifications) {
        this.users = users;
        this.trips = trips;
        this.members = members;
        this.memberships = memberships;
        this.tripService = tripService;
        this.invitations = invitations;
        this.passwords = passwords;
        this.entityManager = entityManager;
        this.events = events;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public AccountDeletionPreview preview(Long userId) {
        requireUser(userId);
        return preview(userId, trips.findAllAccessibleTo(userId));
    }

    private UserModel requireUser(Long userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
    }

    private AccountDeletionPreview preview(Long userId, List<TripModel> accessible) {
        var rows = new ArrayList<AccountDeletionPreview.Trip>();
        var state = new StringBuilder();
        for (TripModel trip : accessible.stream().sorted(Comparator.comparing(TripModel::getId)).toList()) {
            var participants = members.findAllById_TripIdOrderById_UserIdAsc(trip.getId());
            long nonOwnerMembers = participants.stream()
                    .filter(member -> !Objects.equals(member.getUser().getId(), trip.getOwnerId()))
                    .count();
            long others = TripService.countParticipants(trip.getOwnerId(), nonOwnerMembers) - 1;
            rows.add(new AccountDeletionPreview.Trip(trip.getId(), trip.getTitle(),
                    Objects.equals(trip.getOwnerId(), userId), trip.getOwnerId() == null, others));
            state.append(trip.getId()).append(':').append(trip.getOwnerId()).append(':')
                    .append(trip.getTitle()).append(':');
            participants.forEach(member -> state.append(member.getUser().getId()).append(','));
            state.append(';');
        }
        try {
            String snapshot = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(state.toString().getBytes(StandardCharsets.UTF_8)));
            return new AccountDeletionPreview(snapshot, rows, notifications.isConfigured());
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void deleteAccount(Long userId, AccountDeletionRequest request) {
        UserModel user = users.findForUpdate(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
        if (!passwords.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fel lösenord.");
        }

        List<TripModel> accessible = trips.findAllAccessibleTo(userId).stream()
                .sorted(Comparator.comparing(TripModel::getId)).toList();
        // Refresh under a write lock: the preview and earlier JPA reads are not authoritative.
        for (TripModel trip : accessible) {
            entityManager.refresh(trip, LockModeType.PESSIMISTIC_WRITE);
        }
        AccountDeletionPreview current = preview(userId, accessible);
        if (!current.snapshot().equals(request.snapshot())) {
            throw changed();
        }
        Map<Long, AccountDeletionRequest.TripDecision> choices = new HashMap<>();
        for (var choice : request.trips()) {
            if (choices.put(choice.tripId(), choice) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Välj ett alternativ per gemensam resa.");
            }
        }
        Set<Long> ownedShared = current.trips().stream().filter(row -> row.owned() && row.otherParticipants() > 0)
                .map(AccountDeletionPreview.Trip::tripId).collect(Collectors.toSet());
        if (!choices.keySet().equals(ownedShared)) {
            throw changed();
        }

        var notices = new ArrayList<AccountDeletionCompleted.Notice>();
        entityManager.clear();
        for (TripModel prepared : accessible) {
            TripModel trip = trips.findForUpdate(prepared.getId()).orElseThrow(this::changed);
            boolean owned = Objects.equals(trip.getOwnerId(), userId);
            var remaining = members.findAllById_TripIdOrderById_UserIdAsc(trip.getId()).stream()
                    .filter(member -> !member.getUser().getId().equals(userId)).toList();
            var choice = choices.get(trip.getId());
            boolean delete = owned && (remaining.isEmpty() || choice.action() == AccountDeletionRequest.Action.DELETE);
            String text = owned
                    ? (delete ? "Resan har tagits bort för alla deltagare."
                              : "Resan finns kvar men saknar ägare. Du kan fortsätta planeringen och välja Ta över ägarskapet i resan.")
                    : "En deltagare har tagit bort sitt konto och lämnat resan. Gemensamt innehåll finns kvar.";
            String message = owned ? (choice == null ? null : choice.message()) : request.farewell();
            if (message != null && !message.isBlank()) {
                text += "\n\nPersonligt meddelande:\n" + message.trim();
            }
            for (var member : remaining) {
                notices.add(new AccountDeletionCompleted.Notice(member.getUser().getEmail(),
                        "Information om din resa i Journi", trip.getTitle() + "\n\n" + text));
            }
            if (!owned && trip.getOwnerId() != null && !trip.getOwnerId().equals(userId)) {
                notices.add(new AccountDeletionCompleted.Notice(trip.getOwner().getEmail(),
                        "Information om din resa i Journi", trip.getTitle() + "\n\n" + text));
            }
            if (delete) {
                // Database cascades remove child rows. Detach the notification snapshot first.
                entityManager.clear();
                tripService.delete(trip.getId(), userId);
            } else if (owned) {
                invitations.deletePendingForTrip(trip.getId());
                trip.setOwnerId(null);
                entityManager.persist(new TripEventModel(trip.getId(), null, "Borttagen användare",
                        TripEventType.OWNER_DELETED, null, "Borttagen användare"));
            } else {
                memberships.leaveTrip(trip.getId(), userId);
            }
            entityManager.flush();
            entityManager.clear();
        }
        anonymizeHistory(userId);
        notices.add(new AccountDeletionCompleted.Notice(user.getEmail(), "Ditt Journi-konto har tagits bort",
                "Ditt konto har tagits bort. Dina sessioner har avslutats. Kontot kan inte återställas."));
        String image = user.getProfileImage();
        users.delete(user);
        users.flush();
        events.publishEvent(new AccountDeletionCompleted(userId, image, List.copyOf(notices)));
    }

    private void anonymizeHistory(Long userId) {
        entityManager.flush();
        entityManager.createNativeQuery("""
                UPDATE trip_events
                SET actor_id = NULL, actor_name = 'Borttagen användare'
                WHERE actor_id = :userId
                """)
                .setParameter("userId", userId).executeUpdate();
        entityManager.createNativeQuery("""
                UPDATE trip_events
                SET entity_id = NULL, entity_name = 'Borttagen användare'
                WHERE entity_type = 'MEMBER' AND entity_id = :userId
                """)
                .setParameter("userId", userId).executeUpdate();
    }

    private ResponseStatusException changed() {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "Dina resor eller deltagare har ändrats. Gå tillbaka och uppdatera sammanfattningen.");
    }
}

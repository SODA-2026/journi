package com.soda2026.journi.user;

import com.soda2026.journi.tripEvent.TripEventType;

import com.soda2026.journi.tripEvent.TripEventModel;

import com.soda2026.journi.security.UserPrincipal;
import com.soda2026.journi.trip.*;
import com.soda2026.journi.tripMember.*;
import com.soda2026.journi.tripNote.*;
import com.soda2026.journi.passwordResetToken.PasswordResetTokenService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.*;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Import(AccountDeletionIntegrationTest.Config.class)
class AccountDeletionIntegrationTest {
    private static final Path DIRECTORY = Path.of(System.getProperty("java.io.tmpdir"), "kan45-photos-" + UUID.randomUUID());
    @DynamicPropertySource static void properties(DynamicPropertyRegistry registry) {
        registry.add("journi.profile-images.directory", () -> DIRECTORY.toString());
    }
    @TestConfiguration static class Config {
        @Bean FailureListener deletionFailure() { return new FailureListener(); }
    }
    static class FailureListener {
        boolean fail;
        @EventListener public void deleting(AccountDeletionCompleted event) {
            if (fail) throw new IllegalStateException("Simulated rollback");
        }
    }
    @Autowired UserRepository users;
    @Autowired TripRepository trips;
    @Autowired TripService tripService;
    @Autowired TripMemberRepository members;
    @Autowired com.soda2026.journi.invitation.InvitationRepository invitations;
    @Autowired TripNoteRepository notes;
    @Autowired AccountDeletionService deletion;
    @Autowired TripOwnershipService ownership;
    @Autowired TripMemberService memberships;
    @Autowired TripAccessService access;
    @Autowired PasswordEncoder passwords;
    @Autowired SessionRegistry sessions;
    @Autowired PasswordResetTokenService tokens;
    @Autowired ProfileImageService images;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;
    @Autowired PlatformTransactionManager transactions;
    @Autowired WebApplicationContext context;
    @Autowired FailureListener failure;
    @MockitoBean AccountDeletionNotifications notifications;
    private final List<Long> userIds = new ArrayList<>();
    private final List<Long> tripIds = new ArrayList<>();
    private final List<String> sessionIds = new ArrayList<>();

    @BeforeEach void setup() { failure.fail = false; }
    @AfterEach void cleanup() {
        failure.fail = false;
        for (Long id : tripIds) trips.deleteById(id);
        for (Long id : userIds) {
            users.findById(id).ifPresent(user -> images.deleteLocalImage(user.getProfileImage()));
            users.deleteById(id);
        }
        sessionIds.forEach(sessions::removeSessionInformation);
    }
    @AfterAll static void cleanupDirectory() throws Exception { Files.deleteIfExists(DIRECTORY); }

    private UserModel account() {
        UserModel user = users.saveAndFlush(new UserModel("kan45-" + UUID.randomUUID() + "@example.com",
                "Deletion test", passwords.encode("password123"), null));
        userIds.add(user.getId());
        return user;
    }
    private TripModel trip(UserModel owner) {
        TripModel trip = new TripModel();
        trip.setOwnerId(owner == null ? null : owner.getId());
        trip.setTitle("KAN45 test");
        trip.setStartDate(LocalDate.of(2027, 6, 1));
        trip.setEndDate(LocalDate.of(2027, 6, 5));
        trip = trips.saveAndFlush(trip);
        tripIds.add(trip.getId());
        return trip;
    }
    private void join(TripModel trip, UserModel user) { members.saveAndFlush(new TripMemberModel(trip, user)); }
    private AccountDeletionRequest request(UserModel user, List<AccountDeletionRequest.TripDecision> choices) {
        return new AccountDeletionRequest("password123", deletion.preview(user.getId()).snapshot(), choices, "Goodbye");
    }
    private AccountDeletionRequest.TripDecision choice(TripModel trip, AccountDeletionRequest.Action action) {
        return new AccountDeletionRequest.TripDecision(trip.getId(), action, "Personal goodbye");
    }
    private String session(UserModel user) {
        String id = UUID.randomUUID().toString();
        sessions.registerNewSession(id, new UserPrincipal(user));
        sessionIds.add(id);
        return id;
    }

    @Test void deletesAccountTokensPhotoAndAllSessionsAfterCommit() throws Exception {
        UserModel user = account();
        String first = session(user), second = session(user);
        var token = tokens.issueToken(user.getId());
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(10, 10, BufferedImage.TYPE_INT_RGB), "png", bytes);
        String image = images.upload(user.getId(), new MockMultipartFile("photo", "avatar.png", "image/png", bytes.toByteArray())).getProfileImage();
        Path file = DIRECTORY.resolve(image.substring(image.lastIndexOf('/') + 1));
        deletion.deleteAccount(user.getId(), request(user, List.of()));
        assertFalse(users.existsById(user.getId()));
        assertFalse(tokens.isValid(token.token()));
        assertFalse(Files.exists(file));
        assertTrue(sessions.getSessionInformation(first).isExpired());
        assertTrue(sessions.getSessionInformation(second).isExpired());
        verify(notifications).send(argThat(list -> list.size() == 1 && list.getFirst().email().equals(user.getEmail())));
    }

    @Test void preservesSharedTripAndContentButAnonymizesHistory() {
        UserModel owner = account(), participant = account();
        TripModel trip = trip(owner);
        join(trip, participant);
        assertEquals(2, tripService.findMyTrips(participant.getId()).getFirst().participantCount());
        assertEquals(2, memberships.getMembers(trip.getId(), participant.getId()).participantCount());
        assertEquals(1, deletion.preview(owner.getId()).trips().getFirst().otherParticipants());
        var note = notes.saveAndFlush(new TripNoteModel(trip, owner, "Shared content"));
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            entityManager.persist(new TripEventModel(
                    trip.getId(), owner.getId(), owner.getName(),
                    TripEventType.MEMBER_JOINED, owner.getId(), owner.getName()));
            entityManager.persist(new TripEventModel(
                    trip.getId(), owner.getId(), "Museum",
                    TripEventType.ACTIVITY_CREATED, owner.getId(), owner.getName()));
            entityManager.persist(new TripEventModel(
                    trip.getId(), owner.getId(), "Malmö",
                    TripEventType.DESTINATION_ADDED, owner.getId(), owner.getName()));
            entityManager.persist(new TripEventModel(
                    trip.getId(), owner.getId(), "Shared note",
                    TripEventType.NOTE_CREATED, owner.getId(), owner.getName()));
            entityManager.persist(new TripEventModel(
                    trip.getId(), owner.getId(), "Shared trip",
                    TripEventType.TRIP_UPDATED, owner.getId(), owner.getName()));
        });
        deletion.deleteAccount(owner.getId(), request(owner, List.of(choice(trip, AccountDeletionRequest.Action.KEEP))));
        assertNull(trips.findById(trip.getId()).orElseThrow().getOwnerId());
        assertEquals(1, memberships.getMembers(trip.getId(), participant.getId()).participantCount());
        var visible = tripService.findMyTrips(participant.getId());
        assertTrue(visible.stream().anyMatch(row -> row.tripId().equals(trip.getId())
                && row.ownerId() == null && row.participantCount() == 1));
        assertTrue(members.existsById(new TripMemberId(trip.getId(), participant.getId())));
        assertEquals("Shared content", notes.findById(note.getId()).orElseThrow().getContent());
        assertNull(jdbc.queryForObject("SELECT author_id FROM trip_notes WHERE id = ?", Long.class, note.getId()));
        var history = memberships.getEvents(trip.getId(), participant.getId());
        assertFalse(history.isEmpty());

        var preservedEvents = jdbc.queryForList(
                "SELECT entity_id, entity_name, actor_id, actor_name FROM trip_events " +
                "WHERE trip_id = ? AND entity_type <> 'MEMBER'",
                trip.getId());

        assertEquals(4, preservedEvents.size());
        for (var event : preservedEvents) {
            assertEquals(owner.getId(), ((Number) event.get("entity_id")).longValue());
            assertNull(event.get("actor_id"));
            assertEquals("Borttagen användare", event.get("actor_name"));
        }

        assertEquals(
                java.util.Set.of("Museum", "Malmö", "Shared note", "Shared trip"),
                preservedEvents.stream()
                        .map(event -> (String) event.get("entity_name"))
                        .collect(java.util.stream.Collectors.toSet()));

        assertTrue(history.stream().allMatch(event -> event.actorId() == null && event.memberId() == null));
        assertTrue(history.stream().allMatch(event -> event.memberName().equals("Borttagen användare")));
        assertThrows(ResponseStatusException.class, () -> access.requireTripOwnerOrMember(trip.getId(), owner.getId()));
        verify(notifications).send(argThat(list -> list.stream().anyMatch(mail -> mail.email().equals(participant.getEmail()) && mail.text().contains("Personal goodbye"))));
    }

    @Test void removesPersonalAndSelectedSharedTripsButLeavesOtherTrips() {
        UserModel user = account(), other = account();
        TripModel personal = trip(user), shared = trip(user), foreign = trip(other);
        join(shared, other);
        join(foreign, user);
        deletion.deleteAccount(user.getId(), request(user, List.of(choice(shared, AccountDeletionRequest.Action.DELETE))));
        assertFalse(trips.existsById(personal.getId()));
        assertFalse(trips.existsById(shared.getId()));
        assertTrue(trips.existsById(foreign.getId()));
        assertFalse(members.existsById(new TripMemberId(foreign.getId(), user.getId())));
    }

    @Test void lastOwnerlessParticipantDeletesTripWhenLeavingOrDeletingAccount() {
        UserModel first = account(), second = account();
        TripModel left = trip(null), deleted = trip(null);
        join(left, first); join(deleted, second);
        memberships.leaveTrip(left.getId(), first.getId());
        assertFalse(trips.existsById(left.getId()));
        deletion.deleteAccount(second.getId(), request(second, List.of()));
        assertFalse(trips.existsById(deleted.getId()));
    }

    @Test void changedParticipantsAndInvalidChoicesNeverDeleteAccount() {
        UserModel owner = account(), participant = account();
        TripModel trip = trip(owner);
        var stale = request(owner, List.of());
        join(trip, participant);
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> deletion.deleteAccount(owner.getId(), stale)).getStatusCode());
        assertThrows(ResponseStatusException.class, () -> deletion.deleteAccount(owner.getId(), request(owner, List.of())));
        assertTrue(users.existsById(owner.getId()));
        assertEquals(owner.getId(), trips.findById(trip.getId()).orElseThrow().getOwnerId());
        verify(notifications, never()).send(any());
    }

    @Test void wrongPasswordAndRollbackPreserveAccountAndSessions() {
        UserModel owner = account(), participant = account();
        TripModel trip = trip(owner); join(trip, participant);
        String session = session(owner);
        var valid = request(owner, List.of(choice(trip, AccountDeletionRequest.Action.KEEP)));
        var wrong = new AccountDeletionRequest("wrong", valid.snapshot(), valid.trips(), "");
        assertThrows(ResponseStatusException.class, () -> deletion.deleteAccount(owner.getId(), wrong));
        failure.fail = true;
        assertThrows(IllegalStateException.class, () -> deletion.deleteAccount(owner.getId(), valid));
        assertTrue(users.existsById(owner.getId()));
        assertEquals(owner.getId(), trips.findById(trip.getId()).orElseThrow().getOwnerId());
        assertFalse(sessions.getSessionInformation(session).isExpired());
        verify(notifications, never()).send(any());
    }

    @Test void onlyOneCurrentParticipantCanClaimOwnership() throws Exception {
        UserModel first = account(), second = account(), outsider = account();
        TripModel trip = trip(null); join(trip, first); join(trip, second);
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class,
                () -> ownership.claimOwnership(trip.getId(), outsider.getId())).getStatusCode());
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            var results = new ArrayList<Future<Boolean>>();
            for (UserModel user : List.of(first, second)) results.add(executor.submit(() -> {
                start.await();
                try { ownership.claimOwnership(trip.getId(), user.getId()); return true; }
                catch (ResponseStatusException exception) { assertEquals(HttpStatus.CONFLICT, exception.getStatusCode()); return false; }
            }));
            start.countDown();
            int winners = 0;
            for (var result : results) if (result.get(15, TimeUnit.SECONDS)) winners++;
            assertEquals(1, winners);
            Long owner = trips.findById(trip.getId()).orElseThrow().getOwnerId();
            assertTrue(Set.of(first.getId(), second.getId()).contains(owner));
            assertFalse(members.existsById(new TripMemberId(trip.getId(), owner)));
        } finally { executor.shutdownNow(); }
    }

    @Test void fullMailQueueDoesNotUndoCommittedDeletion() {
        UserModel user = account();
        doThrow(new org.springframework.core.task.TaskRejectedException("Queue full")).when(notifications).send(any());
        assertDoesNotThrow(() -> deletion.deleteAccount(user.getId(), request(user, List.of())));
        assertFalse(users.existsById(user.getId()));
    }

    @Test void acceptedInvitationDisappearsWhenInviteeDeletesAccount() {
        UserModel owner = account(), participant = account();
        TripModel trip = trip(owner); join(trip, participant);
        jdbc.update("INSERT INTO invitations (trip_id, inviter_id, invitee_id, status, responded_at) VALUES (?, ?, ?, 'ACCEPTED', NOW())",
                trip.getId(), owner.getId(), participant.getId());
        deletion.deleteAccount(participant.getId(), request(participant, List.of()));
        assertFalse(users.existsById(participant.getId()));
        assertFalse(members.existsById(new TripMemberId(trip.getId(), participant.getId())));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM invitations WHERE trip_id = ?", Integer.class, trip.getId()));
        assertTrue(trips.existsById(trip.getId()));
    }

    @Test void acceptedInvitationRemainsWhenParticipantOnlyLeavesTrip() {
        UserModel owner = account(), participant = account();
        TripModel trip = trip(owner); join(trip, participant);
        jdbc.update("INSERT INTO invitations (trip_id, inviter_id, invitee_id, status, responded_at) VALUES (?, ?, ?, 'ACCEPTED', NOW())",
                trip.getId(), owner.getId(), participant.getId());
        assertTrue(invitations.findSentByUserId(owner.getId()).getFirst().participating());
        memberships.leaveTrip(trip.getId(), participant.getId());
        assertFalse(invitations.findSentByUserId(owner.getId()).getFirst().participating());
        assertTrue(users.existsById(participant.getId()));
        assertFalse(members.existsById(new TripMemberId(trip.getId(), participant.getId())));
        assertEquals("ACCEPTED", jdbc.queryForObject("SELECT status FROM invitations WHERE trip_id = ? AND invitee_id = ?",
                String.class, trip.getId(), participant.getId()));
    }

    @Test void pendingInvitationsCannotBeAcceptedAfterOwnerDeletion() {
        UserModel owner = account(), participant = account(), invited = account();
        TripModel trip = trip(owner); join(trip, participant);
        Long invitation = new TransactionTemplate(transactions).execute(status -> {
            var model = new com.soda2026.journi.invitation.InvitationModel(
                    entityManager.getReference(TripModel.class, trip.getId()),
                    entityManager.getReference(UserModel.class, owner.getId()),
                    entityManager.getReference(UserModel.class, invited.getId()));
            entityManager.persist(model);
            entityManager.flush();
            return model.getId();
        });
        deletion.deleteAccount(owner.getId(), request(owner, List.of(choice(trip, AccountDeletionRequest.Action.KEEP))));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM invitations WHERE id = ?", Integer.class, invitation));
        assertFalse(members.existsById(new TripMemberId(trip.getId(), invited.getId())));
    }

    @Test void activitiesSurviveWithoutExposingDeletedCreator() {
        UserModel owner = account(), participant = account();
        TripModel trip = trip(owner); join(trip, participant);
        Long city = jdbc.queryForObject("SELECT id FROM cities ORDER BY id LIMIT 1", Long.class);
        Long activity = new TransactionTemplate(transactions).execute(status -> {
            var destination = new com.soda2026.journi.tripDestination.TripDestinationModel(
                    entityManager.getReference(TripModel.class, trip.getId()),
                    entityManager.getReference(com.soda2026.journi.city.CityModel.class, city), 0);
            entityManager.persist(destination);
            var model = new com.soda2026.journi.tripActivity.TripActivityModel();
            model.setName("Shared activity");
            model.setTripDestination(destination);
            model.setCreatedBy(entityManager.getReference(UserModel.class, owner.getId()));
            entityManager.persist(model);
            entityManager.flush();
            return model.getId();
        });
        deletion.deleteAccount(owner.getId(), request(owner, List.of(choice(trip, AccountDeletionRequest.Action.KEEP))));
        assertEquals("Shared activity", jdbc.queryForObject("SELECT name FROM trip_activities WHERE id = ?", String.class, activity));
        assertNull(jdbc.queryForObject("SELECT created_by FROM trip_activities WHERE id = ?", Long.class, activity));
    }

    @Test void otherLoggedInSessionIsRejectedAfterHttpDeletion() throws Exception {
        UserModel user = account();
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var first = new org.springframework.mock.web.MockHttpSession();
        var second = new org.springframework.mock.web.MockHttpSession();
        for (var session : List.of(first, second)) {
            mvc.perform(post("/api/auth/login").session(session).with(csrf()).contentType("application/json")
                    .content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"password123\"}"))
                    .andExpect(status().isOk());
            sessionIds.add(session.getId());
        }
        String snapshot = deletion.preview(user.getId()).snapshot();
        mvc.perform(post("/api/users/me/deletion").session(first).with(csrf()).contentType("application/json")
                .content("{\"password\":\"password123\",\"snapshot\":\"" + snapshot + "\",\"trips\":[],\"farewell\":\"\"}"))
                .andExpect(status().isNoContent());
        assertTrue(first.isInvalid());
        mvc.perform(get("/api/auth/me").session(second)).andExpect(status().isUnauthorized());
        assertFalse(users.existsById(user.getId()));
    }

    @Test void deletionApiRequiresSessionCsrfAndValidMessages() throws Exception {
        UserModel user = account();
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        mvc.perform(post("/api/users/me/deletion").with(csrf()).contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/users/me/deletion").with(user(new UserPrincipal(user))).contentType("application/json").content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/users/me/deletion").with(user(new UserPrincipal(user))).with(csrf()).contentType("application/json")
                .content("{\"password\":\"password123\",\"snapshot\":\"test\",\"trips\":[],\"farewell\":\"" + "x".repeat(501) + "\"}"))
                .andExpect(status().isBadRequest());
        assertTrue(users.existsById(user.getId()));
    }
}

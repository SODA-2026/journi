package com.soda2026.journi.user;

import com.soda2026.journi.passwordResetToken.*;

import com.soda2026.journi.security.UserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.web.context.WebApplicationContext;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Import(PasswordChangeIntegrationTest.Config.class)
class PasswordChangeIntegrationTest {
    @TestConfiguration
    static class Config {
        @Bean FailureListener failureListener() { return new FailureListener(); }
    }

    static class FailureListener {
        boolean fail;
        @EventListener public void onChange(PasswordChanged event) {
            if (fail) throw new IllegalStateException("Simulated transaction failure");
        }
    }

    @Autowired UserRepository users;
    @Autowired PasswordResetTokenService tokens;
    @Autowired PasswordChangeService changes;
    @Autowired PasswordEncoder encoder;
    @Autowired SessionRegistry sessions;
    @Autowired FailureListener failure;
    @Autowired WebApplicationContext context;
    UserModel user;
    String sessionId;

    @BeforeEach void setup() {
        user = users.saveAndFlush(new UserModel("kan126-test-" + UUID.randomUUID() + "@example.com",
                "Password change test", encoder.encode("old-password"), null));
        sessionId = UUID.randomUUID().toString();
        sessions.registerNewSession(sessionId, new UserPrincipal(user));
    }

    @AfterEach void cleanup() {
        failure.fail = false;
        sessions.removeSessionInformation(sessionId);
        if (user != null) users.deleteById(user.getId());
    }

    private ChangePasswordRequestDTO request(String current, String next) {
        return new ChangePasswordRequestDTO(current, next, next);
    }

    @Test void changeKeepsCurrentSessionAndRevokesOtherSessionsAndLinks() {
        String otherSession = UUID.randomUUID().toString();
        sessions.registerNewSession(otherSession, new UserPrincipal(user));
        String first = tokens.issueToken(user.getId()).token();
        String second = tokens.issueToken(user.getId()).token();
        try {
            changes.changePassword(user.getId(), request("old-password", "new-password"), sessionId);
            assertTrue(encoder.matches("new-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
            assertFalse(tokens.isValid(first));
            assertFalse(tokens.isValid(second));
            assertFalse(sessions.getSessionInformation(sessionId).isExpired());
            assertTrue(sessions.getSessionInformation(otherSession).isExpired());
            // A second change must check the latest hash even though this session predates the first change.
            assertThrows(ResponseStatusException.class,
                    () -> changes.changePassword(user.getId(), request("old-password", "another-password"), sessionId));
            changes.changePassword(user.getId(), request("new-password", "another-password"), sessionId);
        } finally {
            sessions.removeSessionInformation(otherSession);
        }
    }

    @Test void rejectedChangesLeavePasswordLinksAndSessionsUntouched() {
        String token = tokens.issueToken(user.getId()).token();
        for (ChangePasswordRequestDTO request : new ChangePasswordRequestDTO[]{
                request("wrong-password", "new-password"), request("old-password", "old-password"),
                new ChangePasswordRequestDTO("old-password", "new-password", "different-password"),
                request("old-password", "å".repeat(37))}) {
            assertEquals(400, assertThrows(ResponseStatusException.class,
                    () -> changes.changePassword(user.getId(), request, sessionId)).getStatusCode().value());
        }
        assertTrue(encoder.matches("old-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
        assertTrue(tokens.isValid(token));
        assertFalse(sessions.getSessionInformation(sessionId).isExpired());
    }

    @Test void transactionFailureKeepsPasswordTokenAndOtherSession() {
        String token = tokens.issueToken(user.getId()).token();
        failure.fail = true;
        assertThrows(IllegalStateException.class,
                () -> changes.changePassword(user.getId(), request("old-password", "new-password"), "another-session"));
        assertTrue(encoder.matches("old-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
        assertTrue(tokens.isValid(token));
        assertFalse(sessions.getSessionInformation(sessionId).isExpired());
    }

    @Test void httpChangePreservesOnlyCurrentLoginAndRequiresAuthenticationCsrfAndValidInput() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity()).build();
        String body = "{\"currentPassword\":\"old-password\",\"newPassword\":\"new-password\",\"confirmPassword\":\"new-password\"}";
        mvc.perform(post("/api/users/me/password")
                .with(csrf())
                .contentType("application/json").content(body))
                .andExpect(status().isUnauthorized());
        var first = login(mvc, "old-password");
        var second = login(mvc, "old-password");
        try {
            mvc.perform(post("/api/users/me/password")
                    .session(first).contentType("application/json").content(body))
                    .andExpect(status().isForbidden());
            mvc.perform(post("/api/users/me/password")
                    .session(first).with(csrf())
                    .contentType("application/json").content(body.replace("new-password", "short")))
                    .andExpect(status().isBadRequest());
            mvc.perform(post("/api/users/me/password")
                    .session(first).with(csrf())
                    .contentType("application/json").content(body.replace("old-password", "å".repeat(37))))
                    .andExpect(status().isBadRequest());
            mvc.perform(post("/api/users/me/password")
                    .session(first).with(csrf())
                    .contentType("application/json").content(body))
                    .andExpect(status().isNoContent());
            mvc.perform(get("/api/auth/me").session(first))
                    .andExpect(status().isOk());
            mvc.perform(get("/api/auth/me").session(second))
                    .andExpect(status().isUnauthorized());
            mvc.perform(post("/api/auth/login")
                    .with(csrf())
                    .contentType("application/json").content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"old-password\"}"))
                    .andExpect(status().isUnauthorized());
            var fresh = login(mvc, "new-password");
            sessions.removeSessionInformation(fresh.getId());
        } finally {
            sessions.removeSessionInformation(first.getId());
            sessions.removeSessionInformation(second.getId());
        }
    }

    private MockHttpSession login(MockMvc mvc,
            String password) throws Exception {
        return (MockHttpSession) mvc.perform(
                post("/api/auth/login")
                        .with(csrf())
                        .contentType("application/json").content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test void repeatedWrongPasswordsAreLimitedAcrossAddressesWithoutChangingTheAccount() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var session = login(mvc, "old-password");
        String address = "kan126-" + UUID.randomUUID();
        String body = "{\"currentPassword\":\"wrong-password\",\"newPassword\":\"new-password\",\"confirmPassword\":\"new-password\"}";
        try {
            for (int attempt = 0; attempt < 6; attempt++) {
                String attemptAddress = address + "-" + attempt;
                mvc.perform(post("/api/users/me/password").session(session).with(csrf())
                        .with(request -> {
                            request.setRemoteAddr(attemptAddress);
                            return request;
                        })
                        .contentType("application/json").content(body))
                        .andExpect(status().is(attempt < 5 ? 400 : 429));
            }
            assertTrue(encoder.matches("old-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
            assertFalse(sessions.getSessionInformation(session.getId()).isExpired());
        } finally {
            sessions.removeSessionInformation(session.getId());
        }
    }
}

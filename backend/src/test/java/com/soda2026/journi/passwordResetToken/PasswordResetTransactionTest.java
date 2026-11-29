package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.security.UserPrincipal;
import com.soda2026.journi.user.UserModel;
import com.soda2026.journi.user.UserRepository;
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

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Import(PasswordResetTransactionTest.Config.class)
class PasswordResetTransactionTest {
    @TestConfiguration
    static class Config {
        @Bean FailureListener failureListener() { return new FailureListener(); }
    }

    static class FailureListener {
        boolean fail;
        @EventListener public void onReset(PasswordResetCompleted event) {
            if (fail) throw new IllegalStateException("Simulated transaction failure");
        }
    }

    @Autowired UserRepository users;
    @Autowired PasswordResetTokenService tokens;
    @Autowired PasswordResetTokenRepository tokenRepository;
    @Autowired PasswordResetService resets;
    @Autowired PasswordEncoder encoder;
    @Autowired SessionRegistry sessions;
    @Autowired FailureListener failure;
    UserModel user;
    String sessionId;

    @BeforeEach void setup() {
        user = users.saveAndFlush(new UserModel("kan44-test-" + UUID.randomUUID() + "@example.com",
                "Reset test", encoder.encode("old-password"), null));
        sessionId = UUID.randomUUID().toString();
        sessions.registerNewSession(sessionId, new UserPrincipal(user));
    }

    @AfterEach void cleanup() {
        failure.fail = false;
        sessions.removeSessionInformation(sessionId);
        if (user != null) users.deleteById(user.getId());
    }

    @Test void successfulResetIsSingleUseAndRevokesOtherTokensAndSessions() {
        String first = tokens.issueToken(user.getId()).token();
        String second = tokens.issueToken(user.getId()).token();
        resets.resetPassword(new ResetPasswordRequestDTO(first, "new-password"));
        assertTrue(encoder.matches("new-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
        assertFalse(tokens.isValid(first));
        assertFalse(tokens.isValid(second));
        assertTrue(sessions.getSessionInformation(sessionId).isExpired());
        assertThrows(ResponseStatusException.class,
                () -> resets.resetPassword(new ResetPasswordRequestDTO(first, "another-password")));
    }

    @Test void failureRollsBackBothPasswordChangeAndTokenConsumption() {
        String token = tokens.issueToken(user.getId()).token();
        failure.fail = true;
        assertThrows(IllegalStateException.class,
                () -> resets.resetPassword(new ResetPasswordRequestDTO(token, "new-password")));
        assertTrue(encoder.matches("old-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
        assertTrue(tokens.isValid(token));
        assertFalse(sessions.getSessionInformation(sessionId).isExpired());
    }

    @Test void expiredLinkCannotChangePasswordOrEndSessions() {
        String rawToken = tokens.issueToken(user.getId()).token();
        var token = tokenRepository.findByTokenHash(PasswordResetTokenService.hashToken(rawToken)).orElseThrow();
        token.setExpiresAt(java.time.Instant.now().minusSeconds(60));
        tokenRepository.saveAndFlush(token);

        assertFalse(tokens.isValid(rawToken));
        var error = assertThrows(ResponseStatusException.class,
                () -> resets.resetPassword(new ResetPasswordRequestDTO(rawToken, "new-password")));
        assertEquals(400, error.getStatusCode().value());
        assertTrue(encoder.matches("old-password", users.findById(user.getId()).orElseThrow().getPasswordHash()));
        assertNull(tokenRepository.findById(token.getId()).orElseThrow().getUsedAt());
        assertFalse(sessions.getSessionInformation(sessionId).isExpired());
    }
}

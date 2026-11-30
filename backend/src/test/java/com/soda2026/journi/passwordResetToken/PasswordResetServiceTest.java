package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.user.UserModel;
import com.soda2026.journi.user.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PasswordResetServiceTest {
    final PasswordResetTokenRepository tokens = mock(PasswordResetTokenRepository.class);
    final PasswordResetTokenService tokenService = mock(PasswordResetTokenService.class);
    final UserRepository users = mock(UserRepository.class);
    final EntityManager entityManager = mock(EntityManager.class);
    final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    final PasswordResetService service = new PasswordResetService(tokens, tokenService, users, entityManager, encoder, events);
    UserModel user;

    @BeforeEach
    void setup() {
        user = new UserModel("user@example.com", "User", "old-password-hash", null);
        user.setId(42L);
        var token = new PasswordResetTokenModel();
        token.setUserId(42L);
        when(tokens.findByTokenHash(PasswordResetTokenService.hashToken("secret"))).thenReturn(Optional.of(token));
        when(entityManager.find(UserModel.class, 42L, LockModeType.PESSIMISTIC_WRITE)).thenReturn(user);
    }

    @Test
    void resetsPasswordForTokenOwnerAndInvalidatesOtherTokens() {
        when(tokenService.consume("secret")).thenReturn(true);
        service.resetPassword(new ResetPasswordRequestDTO("secret", "new-password"));
        assertTrue(encoder.matches("new-password", user.getPasswordHash()));
        verify(users).save(user);
        verify(tokens).markAllUsedForUser(eq(42L), any());
        verify(events).publishEvent(new PasswordResetCompleted(42L));
    }

    @Test
    void usedOrExpiredTokenCannotChangePassword() {
        when(tokenService.consume("secret")).thenReturn(false);
        assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(new ResetPasswordRequestDTO("secret", "new-password")));
        assertEquals("old-password-hash", user.getPasswordHash());
        verifyNoInteractions(users, events);
        verify(tokens, never()).markAllUsedForUser(any(), any());
    }

    @Test
    void unknownTokenCannotChangePassword() {
        when(tokens.findByTokenHash(any())).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(new ResetPasswordRequestDTO("unknown", "new-password")));
        verifyNoInteractions(entityManager, tokenService, users, events);
    }

    @Test
    void multibytePasswordOverBcryptLimitIsRejectedBeforeConsumingToken() {
        assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(new ResetPasswordRequestDTO("secret", "å".repeat(37))));
        verifyNoInteractions(tokenService, users, events);
    }
}

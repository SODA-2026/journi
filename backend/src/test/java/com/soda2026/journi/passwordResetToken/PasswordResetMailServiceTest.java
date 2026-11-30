package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.user.UserModel;
import com.soda2026.journi.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PasswordResetMailServiceTest {
    final UserRepository users = mock(UserRepository.class);
    final PasswordResetTokenService tokens = mock(PasswordResetTokenService.class);
    final JavaMailSender sender = mock(JavaMailSender.class);
    final PasswordResetMailService service = new PasswordResetMailService(users, tokens, sender,
            "sender@example.com", "http://localhost:5173/", true, "smtp-user", "test-only-key");

    @Test void sendsOnlyToAccountEmailWithConfiguredFrontendUrl() {
        var user = new UserModel("recipient@example.com", "User", "hash", null);
        user.setId(42L);
        when(users.findByEmail("recipient@example.com")).thenReturn(Optional.of(user));
        when(tokens.issueToken(42L)).thenReturn(new PasswordResetTokenDTO("random-token"));
        service.sendResetLink("recipient@example.com");
        var message = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender).send(message.capture());
        assertArrayEquals(new String[]{"recipient@example.com"}, message.getValue().getTo());
        assertEquals("sender@example.com", message.getValue().getFrom());
        assertTrue(message.getValue().getText().contains("http://localhost:5173/reset-password?token=random-token"));
        assertTrue(message.getValue().getText().contains("30 minuter"));
    }

    @Test void unknownEmailDoesNotIssueTokenOrSendMail() {
        when(users.findByEmail(any())).thenReturn(Optional.empty());
        service.sendResetLink("unknown@example.com");
        verifyNoInteractions(tokens, sender);
    }

    @Test void disabledMailCannotSendOrIssueTokens() {
        var disabled = new PasswordResetMailService(users, tokens, sender,
                "", "http://localhost:5173", false, "", "");
        assertFalse(disabled.isConfigured());
        disabled.sendResetLink("user@example.com");
        verifyNoInteractions(users, tokens, sender);
    }

    @Test void rateLimitsKnownAndUnknownAddressesEqually() {
        var limiter = new PasswordResetRateLimiter();
        assertTrue(limiter.allow("request", "ip-1", "user@example.com"));
        assertFalse(limiter.allow("request", "ip-2", "user@example.com"));
        assertTrue(limiter.allow("request", "ip-1", "unknown@example.com"));
        assertFalse(limiter.allow("request", "ip-2", "unknown@example.com"));
        for (int i = 0; i < 5; i++) assertTrue(limiter.allow("confirm", "ip-3", null));
        assertFalse(limiter.allow("confirm", "ip-3", null));
    }
}

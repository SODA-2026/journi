package com.soda2026.journi.user;

import com.soda2026.journi.passwordResetToken.PasswordResetTokenRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

@Service
public class PasswordChangeService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final PasswordResetTokenRepository tokens;
    private final ApplicationEventPublisher events;

    public PasswordChangeService(UserRepository users, PasswordEncoder passwords,
            PasswordResetTokenRepository tokens, ApplicationEventPublisher events) {
        this.users = users;
        this.passwords = passwords;
        this.tokens = tokens;
        this.events = events;
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequestDTO request, String currentSessionId) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw invalid("Lösenorden matchar inte.");
        }
        if (request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw invalid("Lösenordet är för långt.");
        }
        // Use the current database hash, not the hash captured when the session was created.
        UserModel user = users.findForUpdate(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
        if (!passwords.matches(request.currentPassword(), user.getPasswordHash())) {
            throw invalid("Det nuvarande lösenordet är felaktigt.");
        }
        if (passwords.matches(request.newPassword(), user.getPasswordHash())) {
            throw invalid("Det nya lösenordet måste skilja sig från det nuvarande.");
        }
        user.setPasswordHash(passwords.encode(request.newPassword()));
        users.saveAndFlush(user);
        tokens.markAllUsedForUser(userId, Instant.now());
        events.publishEvent(new PasswordChanged(userId, currentSessionId));
    }

    private ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}

package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.user.UserModel;
import com.soda2026.journi.user.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.nio.charset.StandardCharsets;

@Service
public class PasswordResetService {
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordResetTokenService tokenService;
    private final UserRepository userRepository;
    private final EntityManager entityManager;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationEventPublisher eventPublisher;

    public PasswordResetService(
            PasswordResetTokenRepository tokenRepository,
            PasswordResetTokenService tokenService,
            UserRepository userRepository,
            EntityManager entityManager,
            PasswordEncoder passwordEncoder,
            ApplicationEventPublisher eventPublisher
    ) {
        this.tokenRepository = tokenRepository;
        this.tokenService = tokenService;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
        this.passwordEncoder = passwordEncoder;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequestDTO request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lösenordet är för långt.");
        }
        PasswordResetTokenModel token = tokenRepository
                .findByTokenHash(PasswordResetTokenService.hashToken(request.token()))
                .orElseThrow(this::invalidToken);
        // Serialize resets for one user, including different valid links.
        UserModel user = entityManager.find(UserModel.class, token.getUserId(), LockModeType.PESSIMISTIC_WRITE);
        if (user == null || !tokenService.consume(request.token())) {
            throw invalidToken();
        }

        user.setPasswordHash(passwordEncoder.encode(request.password()));
        userRepository.save(user);
        tokenRepository.markAllUsedForUser(user.getId(), Instant.now());
        eventPublisher.publishEvent(new PasswordResetCompleted(user.getId()));
    }

    private ResponseStatusException invalidToken() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Länken är ogiltig eller har gått ut. Begär en ny länk.");
    }
}

package com.soda2026.journi.passwordResetToken;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.MethodArgumentNotValidException;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/password-reset")
public class PasswordResetController {
    private final PasswordResetMailService mailService;
    private final PasswordResetService passwordResetService;
    private final PasswordResetRateLimiter rateLimiter;

    public PasswordResetController(
            PasswordResetMailService mailService,
            PasswordResetService passwordResetService,
            PasswordResetRateLimiter rateLimiter
    ) {
        this.mailService = mailService;
        this.passwordResetService = passwordResetService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/request")
    public ResponseEntity<Map<String, String>> requestReset(@Valid @RequestBody PasswordResetRequestDTO body,
            HttpServletRequest request) {
        if (!mailService.isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Återställning är tillfälligt otillgänglig. Försök igen senare.");
        }
        String email = body.email().trim();
        if (!rateLimiter.allow("request", request.getRemoteAddr(), email.toLowerCase(Locale.ROOT))) {
            throw tooManyRequests();
        }
        try {
            mailService.sendResetLink(email);
        } catch (TaskRejectedException exception) {
            throw tooManyRequests();
        }
        return ResponseEntity.accepted().body(Map.of("message",
                "Om kontot finns skickar vi ett mejl med en återställningslänk."));
    }

    @PostMapping("/confirm")
    public ResponseEntity<Void> confirmReset(@Valid @RequestBody ResetPasswordRequestDTO body,
            HttpServletRequest request) {
        if (!rateLimiter.allow("confirm", request.getRemoteAddr(), null)) {
            throw tooManyRequests();
        }
        passwordResetService.resetPassword(body);
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> invalidInput() {
        // Never echo or log rejected passwords or tokens in validation details.
        return ResponseEntity.badRequest().body(Map.of("message", "Kontrollera uppgifterna och försök igen."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> resetError(ResponseStatusException exception) {
        // Return directly: forwarding to the protected /error endpoint masks 400 as 401.
        return ResponseEntity.status(exception.getStatusCode()).body(Map.of("message",
                exception.getReason() == null ? "Återställningen misslyckades." : exception.getReason()));
    }

    private ResponseStatusException tooManyRequests() {
        return new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                "För många försök. Vänta en minut och försök igen.");
    }
}

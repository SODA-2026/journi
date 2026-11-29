package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class PasswordResetMailService {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetMailService.class);
    private final UserRepository userRepository;
    private final PasswordResetTokenService tokenService;
    private final JavaMailSender mailSender;
    private final String from;
    private final String frontendUrl;
    private final boolean configured;

    public PasswordResetMailService(
            UserRepository userRepository,
            PasswordResetTokenService tokenService,
            JavaMailSender mailSender,
            @Value("${journi.password-reset.from:}") String from,
            @Value("${journi.password-reset.frontend-url:http://localhost:5173}") String frontendUrl,
            @Value("${journi.password-reset.enabled:false}") boolean enabled,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.password:}") String password
    ) {
        this.userRepository = userRepository;
        this.tokenService = tokenService;
        this.mailSender = mailSender;
        this.from = from;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.configured = enabled && !from.isBlank() && !username.isBlank() && !password.isBlank();
    }

    public boolean isConfigured() {
        return configured;
    }

    // The HTTP response must not reveal account existence through SMTP latency.
    @Async("passwordResetMailExecutor")
    public void sendResetLink(String email) {
        if (!isConfigured()) {
            return;
        }
        try {
            userRepository.findByEmail(email).ifPresent(user -> {
                var token = tokenService.issueToken(user.getId()).token();
                var message = new SimpleMailMessage();
                message.setFrom(from);
                message.setTo(user.getEmail());
                message.setSubject("Återställ ditt lösenord i Journi");
                message.setText("Öppna länken för att välja ett nytt lösenord:\n\n"
                        + frontendUrl + "/reset-password?token=" + token
                        + "\n\nLänken gäller i 30 minuter och kan bara användas en gång."
                        + "\nOm du inte begärde detta kan du ignorera mejlet. Ditt lösenord har inte ändrats.");
                mailSender.send(message);
            });
        } catch (RuntimeException exception) {
            // Do not log email contents, recipient addresses, credentials or tokens.
            log.error("Password reset email could not be delivered. Check the SMTP configuration.");
        }
    }
}

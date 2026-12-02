package com.soda2026.journi.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class AccountDeletionNotifications {
    private static final Logger log = LoggerFactory.getLogger(AccountDeletionNotifications.class);
    private final JavaMailSender sender;
    private final String from;
    private final boolean configured;

    public AccountDeletionNotifications(JavaMailSender sender,
            @Value("${journi.password-reset.from:}") String from,
            @Value("${journi.password-reset.enabled:false}") boolean enabled,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.password:}") String password) {
        this.sender = sender;
        this.from = from;
        this.configured = enabled && !from.isBlank() && !username.isBlank() && !password.isBlank();
    }

    public boolean isConfigured() {
        return configured;
    }

    @Async("passwordResetMailExecutor")
    public void send(List<AccountDeletionCompleted.Notice> notices) {
        if (!configured) {
            log.warn("Account deletion emails are disabled or not configured.");
            return;
        }
        for (var notice : notices) {
            try {
                var message = new SimpleMailMessage();
                message.setFrom(from);
                message.setTo(notice.email());
                message.setSubject(notice.subject());
                message.setText(notice.text());
                sender.send(message);
            } catch (RuntimeException exception) {
                // Do not log recipients, farewell messages or SMTP credentials.
                log.error("An account deletion email could not be delivered.");
            }
        }
    }
}

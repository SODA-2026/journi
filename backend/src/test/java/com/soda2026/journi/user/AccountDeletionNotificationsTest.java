package com.soda2026.journi.user;

import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class AccountDeletionNotificationsTest {
    @Test void continuesWithOtherRecipientsAfterOneDeliveryFails() {
        JavaMailSender sender = mock(JavaMailSender.class);
        var notifications = new AccountDeletionNotifications(sender, "journi@example.com", true, "smtp-user", "smtp-key");
        doThrow(new MailSendException("Provider unavailable")).doNothing().when(sender).send(any(SimpleMailMessage.class));
        assertDoesNotThrow(() -> notifications.send(List.of(
                new AccountDeletionCompleted.Notice("first@example.com", "Journi", "First message"),
                new AccountDeletionCompleted.Notice("second@example.com", "Journi", "Second message"))));
        verify(sender, times(2)).send(any(SimpleMailMessage.class));
    }

    @Test void disabledMailDoesNotAttemptDelivery() {
        JavaMailSender sender = mock(JavaMailSender.class);
        var notifications = new AccountDeletionNotifications(sender, "", false, "", "");
        assertFalse(notifications.isConfigured());
        notifications.send(List.of(new AccountDeletionCompleted.Notice("test@example.com", "Journi", "Message")));
        verifyNoInteractions(sender);
    }
}

package com.soda2026.journi.user;

import com.soda2026.journi.security.UserSessions;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class AccountDeletionEffects {
    private static final Logger log = LoggerFactory.getLogger(AccountDeletionEffects.class);
    private final UserSessions sessions;
    private final ProfileImageService images;
    private final AccountDeletionNotifications notifications;

    public AccountDeletionEffects(UserSessions sessions, ProfileImageService images,
                                  AccountDeletionNotifications notifications) {
        this.sessions = sessions;
        this.images = images;
        this.notifications = notifications;
    }

    @TransactionalEventListener
    public void afterDeletion(AccountDeletionCompleted event) {
        sessions.expireForUser(event.userId());
        try {
            images.deleteLocalImage(event.profileImage());
        } catch (RuntimeException exception) {
            log.error("The deleted account's profile image could not be removed.");
        }
        try {
            notifications.send(event.notices());
        } catch (RuntimeException exception) {
            // A full queue must not turn a committed deletion into an HTTP error.
            log.error("Account deletion emails could not be queued.");
        }
    }
}

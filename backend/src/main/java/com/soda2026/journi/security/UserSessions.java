package com.soda2026.journi.security;

import com.soda2026.journi.passwordResetToken.PasswordResetCompleted;
import com.soda2026.journi.user.PasswordChanged;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class UserSessions {
    private final SessionRegistry registry;

    public UserSessions(SessionRegistry registry) {
        this.registry = registry;
    }

    @TransactionalEventListener
    public void expireSessions(PasswordResetCompleted event) {
        expireForUser(event.userId());
    }

    @TransactionalEventListener
    public void expireOtherSessions(PasswordChanged event) {
        expireSessionsExcept(event.userId(), event.currentSessionId());
    }

    public void expireForUser(Long userId) {
        expireSessionsExcept(userId, null);
    }

    private void expireSessionsExcept(Long userId, String currentSessionId) {
        for (Object principal : registry.getAllPrincipals()) {
            if (principal instanceof UserPrincipal user && user.getId().equals(userId)) {
                registry.getAllSessions(principal, false).stream()
                        .filter(session -> !session.getSessionId().equals(currentSessionId))
                        .forEach(session -> session.expireNow());
            }
        }
    }
}

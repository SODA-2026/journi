package com.soda2026.journi.security;

import com.soda2026.journi.passwordResetToken.PasswordResetCompleted;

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

    public void expireForUser(Long userId) {
        for (Object principal : registry.getAllPrincipals()) {
            if (principal instanceof UserPrincipal user && user.getId().equals(userId)) {
                registry.getAllSessions(principal, false).forEach(session -> session.expireNow());
            }
        }
    }
}

package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.security.UserPrincipal;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PasswordResetSessions {
    private final SessionRegistry registry;

    public PasswordResetSessions(SessionRegistry registry) {
        this.registry = registry;
    }

    @TransactionalEventListener
    public void expireSessions(PasswordResetCompleted event) {
        for (Object principal : registry.getAllPrincipals()) {
            if (principal instanceof UserPrincipal user && user.getId().equals(event.userId())) {
                registry.getAllSessions(principal, false).forEach(session -> session.expireNow());
            }
        }
    }
}

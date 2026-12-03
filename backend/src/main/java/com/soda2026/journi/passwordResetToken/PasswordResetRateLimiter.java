package com.soda2026.journi.passwordResetToken;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class PasswordResetRateLimiter {
    private static final int WINDOW_SECONDS = 60;
    private static final int MAX_TRACKED_KEYS = 10000;
    private static final int MAX_ATTEMPTS_PER_IP = 5;
    private static final int MAX_ATTEMPTS_PER_USER = 5;
    private final Map<String, List<Instant>> attempts = new HashMap<>();

    public synchronized boolean allow(String action, String address, String email) {
        Instant now = Instant.now();
        removeExpiredAttempts(now);
        if (attempts.size() >= MAX_TRACKED_KEYS) {
            return false;
        }

        String ipKey = action + ":ip:" + address;
        List<Instant> ipAttempts = attempts.computeIfAbsent(ipKey, key -> new ArrayList<>());
        if (ipAttempts.size() >= MAX_ATTEMPTS_PER_IP) {
            return false;
        }
        ipAttempts.add(now);
        if (email != null) {
            String emailKey = "email:" + email;
            List<Instant> emailAttempts = attempts.computeIfAbsent(emailKey, key -> new ArrayList<>());
            if (!emailAttempts.isEmpty()) {
                return false;
            }
            emailAttempts.add(now);
        }
        return true;
    }

    public synchronized boolean allowPasswordChange(String address, Long userId) {
        Instant now = Instant.now();
        removeExpiredAttempts(now);

        String ipKey = "change-password:ip:" + address;
        String userKey = "change-password:user:" + userId;
        List<Instant> ipAttempts = attempts.getOrDefault(ipKey, List.of());
        List<Instant> userAttempts = attempts.getOrDefault(userKey, List.of());
        if (ipAttempts.size() >= MAX_ATTEMPTS_PER_IP || userAttempts.size() >= MAX_ATTEMPTS_PER_USER) {
            return false;
        }

        int newKeys = (ipAttempts.isEmpty() ? 1 : 0) + (userAttempts.isEmpty() ? 1 : 0);
        if (attempts.size() + newKeys > MAX_TRACKED_KEYS) {
            return false;
        }

        attempts.computeIfAbsent(ipKey, key -> new ArrayList<>()).add(now);
        attempts.computeIfAbsent(userKey, key -> new ArrayList<>()).add(now);
        return true;
    }

    private void removeExpiredAttempts(Instant now) {
        Instant cutoff = now.minusSeconds(WINDOW_SECONDS);
        attempts.values().forEach(times -> times.removeIf(time -> !time.isAfter(cutoff)));
        attempts.values().removeIf(List::isEmpty);
    }
}

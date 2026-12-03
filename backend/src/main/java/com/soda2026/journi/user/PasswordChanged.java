package com.soda2026.journi.user;

public record PasswordChanged(Long userId, String currentSessionId) {}

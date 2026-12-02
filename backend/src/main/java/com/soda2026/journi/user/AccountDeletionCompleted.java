package com.soda2026.journi.user;

import java.util.List;

public record AccountDeletionCompleted(Long userId, String profileImage, List<Notice> notices) {
    public record Notice(String email, String subject, String text) {}
}

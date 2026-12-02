package com.soda2026.journi.user;

import java.util.List;

public record AccountDeletionPreview(String snapshot, List<Trip> trips, boolean emailAvailable) {
    public record Trip(Long tripId, String title, boolean owned, boolean ownerless, long otherParticipants) {}
}

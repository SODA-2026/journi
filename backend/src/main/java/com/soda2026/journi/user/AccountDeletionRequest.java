package com.soda2026.journi.user;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record AccountDeletionRequest(
        @NotBlank(message = "Ange ditt lösenord.") String password,
        @NotBlank(message = "Uppdatera sammanfattningen.") String snapshot,
        @NotNull(message = "Kontrollera dina val för resorna.") List<@NotNull @Valid TripDecision> trips,
        @Size(max = 500, message = "Meddelandet får innehålla högst 500 tecken.") String farewell
) {
    public enum Action { KEEP, DELETE }

    public record TripDecision(
            @NotNull @Positive(message = "Ogiltig resa.") Long tripId,
            @NotNull(message = "Välj vad som ska hända med resan.") Action action,
            @Size(max = 500, message = "Meddelandet får innehålla högst 500 tecken.") String message
    ) {}
}

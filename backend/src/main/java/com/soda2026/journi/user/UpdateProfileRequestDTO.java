package com.soda2026.journi.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequestDTO(
        @NotBlank(message = "Namn är obligatoriskt")
        @Size(max = 100, message = "Namnet får innehålla högst 100 tecken") String name
) {
}

package com.soda2026.journi.passwordResetToken;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequestDTO(
        @NotBlank @Size(max = 128) String token,
        @NotBlank @Size(min = 8, message = "Lösenordet måste innehålla minst 8 tecken.") String password
) {}

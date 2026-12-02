package com.soda2026.journi.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequestDTO(
        @NotBlank(message = "Ange ditt nuvarande lösenord.") String currentPassword,
        @NotBlank(message = "Ange ett nytt lösenord.")
        @Size(min = 8, message = "Lösenordet måste innehålla minst 8 tecken.") String newPassword,
        @NotBlank(message = "Bekräfta ditt nya lösenord.") String confirmPassword
) {}

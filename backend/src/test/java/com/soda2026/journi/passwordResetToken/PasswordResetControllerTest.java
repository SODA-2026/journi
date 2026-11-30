package com.soda2026.journi.passwordResetToken;

import com.soda2026.journi.security.SecurityConfig;
import com.soda2026.journi.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringJUnitConfig(PasswordResetControllerTest.Config.class)
@WebAppConfiguration
class PasswordResetControllerTest {
    @Configuration
    @EnableWebSecurity
    @EnableWebMvc
    @Import({SecurityConfig.class, PasswordResetController.class})
    static class Config {
        @Bean UserRepository users() { return mock(UserRepository.class); }
        @Bean PasswordResetMailService mail() { return mock(PasswordResetMailService.class); }
        @Bean PasswordResetService resets() { return mock(PasswordResetService.class); }
        @Bean PasswordResetRateLimiter limiter() { return mock(PasswordResetRateLimiter.class); }
    }

    @Autowired WebApplicationContext context;
    @Autowired PasswordResetMailService mail;
    @Autowired PasswordResetService resets;
    @Autowired PasswordResetRateLimiter limiter;
    MockMvc mvc;

    @BeforeEach void setup() {
        reset(mail, resets, limiter);
        when(mail.isConfigured()).thenReturn(true);
        when(limiter.allow(any(), any(), any())).thenReturn(true);
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test void publicRequestReturnsNoTokenOrAccountInformation() throws Exception {
        for (String email : new String[]{"known@example.com", "unknown@example.com"}) {
            mvc.perform(post("/api/auth/password-reset/request").with(csrf())
                    .contentType("application/json").content("{\"email\":\"" + email + "\"}"))
                    .andExpect(status().isAccepted())
                    .andExpect(jsonPath("$.message").value("Om kontot finns skickar vi ett mejl med en återställningslänk."))
                    .andExpect(jsonPath("$.token").doesNotExist())
                    .andExpect(jsonPath("$.userId").doesNotExist());
            verify(mail).sendResetLink(email);
        }
    }

    @Test void csrfIsStillRequired() throws Exception {
        mvc.perform(post("/api/auth/password-reset/request")
                .contentType("application/json").content("{\"email\":\"user@example.com\"}"))
                .andExpect(status().isForbidden());
        verify(mail, never()).sendResetLink(any());
    }

    @Test void invalidPasswordDoesNotReachService() throws Exception {
        mvc.perform(post("/api/auth/password-reset/confirm").with(csrf())
                .contentType("application/json").content("{\"token\":\"secret\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(resets);
    }

    @Test void publicConfirmPassesOnlyTokenAndPassword() throws Exception {
        mvc.perform(post("/api/auth/password-reset/confirm").with(csrf())
                .contentType("application/json").content("{\"token\":\"secret\",\"password\":\"password123\"}"))
                .andExpect(status().isNoContent());
        verify(resets).resetPassword(new ResetPasswordRequestDTO("secret", "password123"));
    }

    @Test void consumedOrExpiredLinkReturnsJson400InsteadOfAnAuthenticationError() throws Exception {
        doThrow(new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.BAD_REQUEST,
                "Länken är ogiltig eller har gått ut. Begär en ny länk."))
                .when(resets).resetPassword(any());
        mvc.perform(post("/api/auth/password-reset/confirm").with(csrf())
                .contentType("application/json").content("{\"token\":\"used-token\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Länken är ogiltig eller har gått ut. Begär en ny länk."));
    }

    @Test void disabledMailAndRateLimitsDoNotSendEmail() throws Exception {
        when(mail.isConfigured()).thenReturn(false);
        mvc.perform(post("/api/auth/password-reset/request").with(csrf())
                .contentType("application/json").content("{\"email\":\"user@example.com\"}"))
                .andExpect(status().isServiceUnavailable());
        when(mail.isConfigured()).thenReturn(true);
        when(limiter.allow(any(), any(), any())).thenReturn(false);
        mvc.perform(post("/api/auth/password-reset/request").with(csrf())
                .contentType("application/json").content("{\"email\":\"user@example.com\"}"))
                .andExpect(status().isTooManyRequests());
        verify(mail, never()).sendResetLink(any());
    }
}

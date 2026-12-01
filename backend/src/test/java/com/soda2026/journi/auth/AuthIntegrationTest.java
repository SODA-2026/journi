package com.soda2026.journi.auth;

import com.soda2026.journi.security.SecurityConfig;
import com.soda2026.journi.user.*;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.springframework.mock.web.MockHttpSession;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringJUnitConfig(AuthIntegrationTest.Config.class)
@WebAppConfiguration
class AuthIntegrationTest {
    @Configuration
    @EnableWebSecurity
    @EnableWebMvc
    @Import({SecurityConfig.class, AuthController.class, AuthService.class, UserService.class, UserMapper.class,
            UserController.class,
            com.soda2026.journi.trip.TripController.class,
            com.soda2026.journi.invitation.InvitationController.class,
            com.soda2026.journi.tripDestination.TripDestinationController.class})
    static class Config {
        @Bean PasswordChangeService passwordChanges() { return mock(PasswordChangeService.class); }
        @Bean com.soda2026.journi.trip.TripService trips() { return mock(com.soda2026.journi.trip.TripService.class); }
        @Bean com.soda2026.journi.tripDestination.TripDestinationService destinations() {
            return mock(com.soda2026.journi.tripDestination.TripDestinationService.class);
        }
        @Bean com.soda2026.journi.invitation.InvitationService invitations() { return mock(com.soda2026.journi.invitation.InvitationService.class); }
        @Bean ProfileImageService profileImages() { return mock(ProfileImageService.class); }
        @Bean AccountDeletionService deletion() { return mock(AccountDeletionService.class); }
        @Bean com.soda2026.journi.passwordResetToken.PasswordResetRateLimiter limiter() {
            return new com.soda2026.journi.passwordResetToken.PasswordResetRateLimiter();
        }
        @Bean com.soda2026.journi.trip.TripOwnershipService ownership() { return mock(com.soda2026.journi.trip.TripOwnershipService.class); }
        @Bean UserRepository users() { return mock(UserRepository.class); }
    }
    @Autowired WebApplicationContext context;
    @Autowired UserRepository users;
    @Autowired com.soda2026.journi.invitation.InvitationService invitations;
    @Autowired PasswordEncoder encoder;
    @Autowired org.springframework.security.core.session.SessionRegistry sessionRegistry;
    @Autowired com.soda2026.journi.trip.TripService trips;
    @Autowired com.soda2026.journi.tripDestination.TripDestinationService destinations;
    MockMvc mvc;
    @BeforeEach void setup() {
        reset(users, trips, destinations, invitations);
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        UserModel user = new UserModel("olena@example.com", "Olena", encoder.encode("password123"), null);
        user.setId(42L);
        when(users.findByEmail("olena@example.com")).thenReturn(Optional.of(user));
    }
    @Test void loginPersistsSessionRotatesIdAndLogoutEndsIt() throws Exception {
        var session = new MockHttpSession();
        String oldId = session.getId();
        mvc.perform(post("/api/auth/login").session(session).with(csrf())
                .contentType("application/json")
                .content("{\"email\":\"olena@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.password").doesNotExist());
        assertNotEquals(oldId, session.getId());
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        assertTrue(session.isInvalid());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }
    @Test void rejectsBadPasswordAndMissingCsrf() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                .content("{\"email\":\"olena@example.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.message").value("Invalid credentials"));
        mvc.perform(post("/api/auth/login").contentType("application/json")
                .content("{\"email\":\"olena@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isForbidden());
    }

    @Test void expiredRegisteredSessionCanNoLongerAccessAccount() throws Exception {
        var result = mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                .content("{\"email\":\"olena@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(sessionRegistry.getSessionInformation(session.getId()));
        sessionRegistry.getSessionInformation(session.getId()).expireNow();
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
        assertTrue(session.isInvalid());
    }
    @Test void registrationHashesPasswordAndSignsIn() throws Exception {
        when(users.saveAndFlush(any())).thenAnswer(call -> {
            UserModel user = call.getArgument(0);
            assertTrue(encoder.matches("password123", user.getPasswordHash()));
            assertNull(user.getLastLogin());
            user.setId(99L);
            when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
            return user;
        });
        var result = mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                .content("{\"name\":\"New user\",\"email\":\"new@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(99))
                .andExpect(jsonPath("$.passwordHash").doesNotExist()).andReturn();
        mvc.perform(get("/api/auth/me").session((MockHttpSession) result.getRequest().getSession(false)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("new@example.com"));
    }
    @Test void validatesRegistrationAndRejectsDuplicateEmail() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                .content("{\"name\":\"\",\"email\":\"invalid\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());
        when(users.existsByEmail("olena@example.com")).thenReturn(true);
        mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                .content("{\"name\":\"Olena\",\"email\":\"olena@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email is already registered"));
    }

    @Test void missingNameReturnsValidationMessageWithoutCreatingUser() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                .content("{\"name\":\"\",\"email\":\"new@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Name is required"))
                .andExpect(jsonPath("$.password").doesNotExist());
        verify(users, never()).saveAndFlush(any());
    }

    @Test void shortPasswordReturnsRequirementWithoutCreatingUser() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                .content("{\"name\":\"New user\",\"email\":\"new@example.com\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Password must contain at least 8 characters"))
                .andExpect(jsonPath("$.password").doesNotExist());
        verify(users, never()).saveAndFlush(any());
    }

    @Test void expiredSessionWithOldCsrfReturnsUnauthorizedWithoutCreatingTrip() throws Exception {
        mvc.perform(post("/trips/create")
                .with(request -> {
                    request.setRequestedSessionId("expired-session");
                    request.setRequestedSessionIdValid(false);
                    return request;
                })
                .header("X-CSRF-TOKEN", "old-token")
                .contentType("application/json")
                .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication required"));
        verifyNoInteractions(trips);
    }

    @Test void browserCsrfTokenMustBeRefreshedAfterLogin() throws Exception {
        var tokenResult = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) tokenResult.getRequest().getSession(false);
        var token = (org.springframework.security.web.csrf.CsrfToken)
                tokenResult.getRequest().getAttribute(org.springframework.security.web.csrf.CsrfToken.class.getName());
        mvc.perform(post("/api/auth/login").session(session).header(token.getHeaderName(), token.getToken())
                .contentType("application/json")
                .content("{\"email\":\"olena@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(session).header(token.getHeaderName(), token.getToken()))
                .andExpect(status().isForbidden());
        var freshResult = mvc.perform(get("/api/auth/csrf").session(session)).andReturn();
        var fresh = (org.springframework.security.web.csrf.CsrfToken)
                freshResult.getRequest().getAttribute(org.springframework.security.web.csrf.CsrfToken.class.getName());
        mvc.perform(post("/api/auth/logout").session(session).header(fresh.getHeaderName(), fresh.getToken()))
                .andExpect(status().isNoContent());
    }
    @Test void tripsAndDestinationsUseSessionIdentity() throws Exception {
        var model = new UserModel("olena@example.com", "Olena", "hash", null);
        model.setId(42L);
        var user = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                .user(new com.soda2026.journi.security.UserPrincipal(model));
        mvc.perform(get("/trips/mine").with(user)).andExpect(status().isOk());
        verify(trips).findMyTrips(42L);
        mvc.perform(post("/api/trips/10/destinations").with(user).with(csrf())
                .contentType("application/json").content("{\"cityId\":4,\"orderIndex\":0}"))
                .andExpect(status().isCreated());
        verify(destinations).createDestination(eq(10L), any(), eq(42L));
    }
    @Test void invitationEndpointsUseSessionIdentityAndRequireCsrf() throws Exception {
        var model = new UserModel("olena@example.com", "Olena", "hash", null);
        model.setId(42L);
        var user = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                .user(new com.soda2026.journi.security.UserPrincipal(model));
        mvc.perform(get("/invitations/mine")).andExpect(status().isUnauthorized());
        mvc.perform(get("/invitations/mine").with(user)).andExpect(status().isOk());
        verify(invitations).getIncomingInvitations(42L);
        mvc.perform(post("/invitations").with(user).contentType("application/json")
                .content("{\"tripId\":10,\"email\":\"guest@example.com\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/invitations").with(user).with(csrf()).contentType("application/json")
                .content("{\"tripId\":10,\"email\":\"guest@example.com\",\"inviterId\":7}"))
                .andExpect(status().isCreated());
        verify(invitations).sendInvitation(any(), eq(42L));
        mvc.perform(post("/invitations").with(user).with(csrf()).contentType("application/json")
                .content("{\"tripId\":10,\"email\":\"invalid\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/invitations/20/accept").with(user).with(csrf())).andExpect(status().isOk());
        verify(invitations).respondToInvitation(20L, 42L, true);
        mvc.perform(post("/invitations/21/decline").with(user).with(csrf())).andExpect(status().isOk());
        verify(invitations).respondToInvitation(21L, 42L, false);
    }

    @Test void issuesCsrfTokenAndRejectsAnonymousRequests() throws Exception {
        mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test void userCreationNeverAcceptsClientProvidedPhoto() throws Exception {
        UserModel existingUser = users.findByEmail("olena@example.com").orElseThrow();
        String existingPhoto = "/api/profile-images/11111111-1111-1111-1111-111111111111.png";
        existingUser.setProfileImage(existingPhoto);
        when(users.saveAndFlush(any())).thenAnswer(call -> {
            UserModel created = call.getArgument(0);
            assertNull(created.getProfileImage());
            created.setId(99L);
            when(users.findByEmail(created.getEmail())).thenReturn(Optional.of(created));
            return created;
        });

        for (String endpoint : new String[]{"/api/auth/register", "/users/create"}) {
            mvc.perform(post(endpoint).with(csrf())
                    .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                            .user(new com.soda2026.journi.security.UserPrincipal(existingUser)))
                    .contentType("application/json")
                    .content("{\"name\":\"New user\",\"email\":\"new@example.com\","
                            + "\"password\":\"password123\",\"profileImage\":\"" + existingPhoto + "\"}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.profileImage").isEmpty());
        }
        verify(users, times(2)).saveAndFlush(any(UserModel.class));
        assertEquals(existingPhoto, existingUser.getProfileImage());
    }

    @Test void profileUpdateUsesSessionIdentityAndPreservesEmailAndPassword() throws Exception {
        UserModel model = users.findByEmail("olena@example.com").orElseThrow();
        model.setProfileImage("https://example.com/current.png");
        String passwordHash = model.getPasswordHash();
        when(users.findForUpdate(42L)).thenReturn(Optional.of(model));
        when(users.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        var result = mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                .content("{\"email\":\"olena@example.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);

        mvc.perform(put("/api/auth/me").session(session).with(csrf()).contentType("application/json")
                .content("{\"id\":99,\"name\":\" Elena \",\"profileImage\":\"https://example.com/avatar.png\",\"email\":\"other@example.com\",\"password\":\"changed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.name").value("Elena"))
                .andExpect(jsonPath("$.email").value("olena@example.com"))
                .andExpect(jsonPath("$.profileImage").value("https://example.com/current.png"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        assertEquals(passwordHash, model.getPasswordHash());
        verify(users, never()).findForUpdate(99L);
        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Elena"));
    }

    @Test void profileRequiresAuthenticationAndCsrf() throws Exception {
        mvc.perform(put("/api/auth/me").with(csrf()).contentType("application/json")
                .content("{\"name\":\"Elena\"}"))
                .andExpect(status().isUnauthorized());
        var model = users.findByEmail("olena@example.com").orElseThrow();
        mvc.perform(put("/api/auth/me")
                .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                        .user(new com.soda2026.journi.security.UserPrincipal(model)))
                .contentType("application/json").content("{\"name\":\"Elena\"}"))
                .andExpect(status().isForbidden());
        verify(users, never()).saveAndFlush(any());
    }

    @Test void profileRejectsInvalidNameBeforeChangingUser() throws Exception {
        var model = users.findByEmail("olena@example.com").orElseThrow();
        when(users.findForUpdate(42L)).thenReturn(Optional.of(model));
        var principal = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                .user(new com.soda2026.journi.security.UserPrincipal(model));
        for (String body : new String[]{
                "{\"name\":\"   \"}",
                "{\"name\":\"" + "x".repeat(101) + "\"}"}) {
            mvc.perform(put("/api/auth/me").with(principal).with(csrf())
                    .contentType("application/json").content(body))
                    .andExpect(status().isBadRequest());
        }
        assertEquals("Olena", model.getName());
        verify(users, never()).saveAndFlush(any());
    }

}

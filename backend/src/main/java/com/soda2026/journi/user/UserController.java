package com.soda2026.journi.user;

import com.soda2026.journi.passwordResetToken.PasswordResetRateLimiter;
import com.soda2026.journi.security.UserPrincipal;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
public class UserController {

    private final UserService userService;
    private final ProfileImageService profileImageService;
    private final AccountDeletionService accountDeletion;
    private final PasswordChangeService passwordChangeService;
    private final PasswordResetRateLimiter rateLimiter;

    public UserController(UserService userService, ProfileImageService profileImageService,
                          AccountDeletionService accountDeletion, PasswordChangeService passwordChangeService,
                          PasswordResetRateLimiter rateLimiter) {
        this.userService = userService;
        this.profileImageService = profileImageService;
        this.accountDeletion = accountDeletion;
        this.passwordChangeService = passwordChangeService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/api/users/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequestDTO data,
            @AuthenticationPrincipal UserPrincipal user, HttpServletRequest request) {
        if (!rateLimiter.allowPasswordChange(request.getRemoteAddr(), user.getId())) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "För många försök. Vänta en minut och försök igen.");
        }
        passwordChangeService.changePassword(user.getId(), data, request.getSession().getId());
    }

    @GetMapping("/api/users/me/deletion-preview")
    public AccountDeletionPreview deletionPreview(@AuthenticationPrincipal UserPrincipal user) {
        return accountDeletion.preview(user.getId());
    }

    @PostMapping("/api/users/me/deletion")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(@Valid @RequestBody AccountDeletionRequest data,
            @AuthenticationPrincipal UserPrincipal user, HttpServletRequest request, HttpServletResponse response) {
        if (!rateLimiter.allow("account-delete", request.getRemoteAddr(), null)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "För många försök. Vänta en minut och försök igen.");
        }
        accountDeletion.deleteAccount(user.getId(), data);
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        var cookie = new Cookie("JSESSIONID", "");
        cookie.setPath("/");
        cookie.setMaxAge(0);
        cookie.setHttpOnly(true);
        response.addCookie(cookie);
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserResponseDTO>> getAll() {
        return ResponseEntity.ok(userService.getAll());
    }

    @PostMapping("/users/create")
    public ResponseEntity<UserResponseDTO> createUser(@Valid @RequestBody UserRequestDTO userRequestDTO) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(userRequestDTO));
    }

    @PutMapping("/api/auth/me")
    public UserResponseDTO updateProfile(
            @Valid @RequestBody UpdateProfileRequestDTO data,
            @AuthenticationPrincipal UserPrincipal user
    ) {
        return userService.updateProfile(user.getId(), data);
    }

    @PostMapping(value = "/api/users/me/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserResponseDTO uploadPhoto(
            @AuthenticationPrincipal UserPrincipal user,
            @RequestParam("photo") MultipartFile photo
    ) {
        return profileImageService.upload(user.getId(), photo);
    }

    @DeleteMapping("/api/users/me/photo")
    public UserResponseDTO removePhoto(@AuthenticationPrincipal UserPrincipal user) {
        return profileImageService.remove(user.getId());
    }

    @GetMapping("/api/profile-images/{filename}")
    public ResponseEntity<Resource> getPhoto(@PathVariable String filename) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache().cachePrivate())
                .contentType(MediaType.IMAGE_PNG)
                .body(profileImageService.getImage(filename));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> invalidRequest(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult()
                .getFieldErrors()
                .getFirst()
                .getDefaultMessage();
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> requestFailed(ResponseStatusException exception) {
        String message = exception.getReason() != null ? exception.getReason() : "Request failed";
        return ResponseEntity.status(exception.getStatusCode()).body(Map.of("message", message));
    }
}

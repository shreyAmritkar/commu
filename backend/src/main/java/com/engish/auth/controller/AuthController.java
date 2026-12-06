package com.engish.auth.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.engish.auth.dto.AuthResponse;
import com.engish.auth.dto.ChangePasswordRequest;
import com.engish.auth.dto.DeleteAccountRequest;
import com.engish.auth.dto.LoginRequest;
import com.engish.auth.dto.RegisterRequest;
import com.engish.auth.dto.UpdateProfileRequest;
import com.engish.auth.dto.UserDto;
import com.engish.auth.security.AuthUser;
import com.engish.auth.service.AuthService;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth & account", description = "Sign up, sign in, and manage your own account")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirements   // public: no token needed
    @Operation(summary = "Create an account", description = "Returns a JWT and the new user.")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return auth.register(request);
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Sign in", description = "Returns a JWT. Paste it into Authorize to try the other endpoints.")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return auth.login(request);
    }

    @GetMapping("/me")
    @Operation(summary = "Get the signed-in user")
    public UserDto me(@AuthenticationPrincipal AuthUser user) {
        return auth.me(user.id());
    }

    @PatchMapping("/me")
    @Operation(summary = "Update your display name")
    public UserDto updateProfile(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody UpdateProfileRequest request) {
        return auth.updateProfile(user.id(), request);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Change your password", description = "Requires the current password. Rate-limited per IP.")
    public void changePassword(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody ChangePasswordRequest request) {
        auth.changePassword(user.id(), request);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete your account", description = "Permanently deletes the account and all its sessions, feedback and notifications.")
    public void deleteAccount(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody DeleteAccountRequest request) {
        auth.deleteAccount(user.id(), request);
    }
}
package com.engish.auth.service;

import com.engish.auth.repository.UserRepository;
import com.engish.auth.security.JwtService;
import com.engish.common.exception.ApiException;
import com.engish.session.repository.SessionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.engish.auth.dto.*;
import com.engish.auth.entity.User;
import com.engish.auth.model.Role;

import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository users;
    private final SessionRepository sessions;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final String dummyHash;   // compared against when the email is unknown, so timing does not reveal it

    public AuthService(UserRepository users, SessionRepository sessions, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.sessions = sessions;
        this.encoder = encoder;
        this.jwt = jwt;
        this.dummyHash = encoder.encode("not-a-real-password");
    }

    public AuthResponse register(RegisterRequest req) {
        String email = req.email().strip().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "An account with that email already exists.");
        }
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(req.password()));
        u.setDisplayName(req.displayName().strip());
        u.setRole(Role.USER);   // registration can never create an admin
        User saved = users.save(u);
        return new AuthResponse(jwt.generate(saved), UserDto.from(saved));
    }

    public AuthResponse login(LoginRequest req) {
        Optional<User> found = users.findByEmailIgnoreCase(req.email().strip());
        boolean passwordOk = encoder.matches(req.password(), found.map(User::getPasswordHash).orElse(dummyHash));
        if (found.isEmpty() || !passwordOk || !found.get().isEnabled()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Incorrect email or password.");
        }
        return new AuthResponse(jwt.generate(found.get()), UserDto.from(found.get()));
    }

    public UserDto me(UUID userId) {
        return UserDto.from(load(userId));
    }

    @Transactional
    public UserDto updateProfile(UUID userId, UpdateProfileRequest req) {
        User u = load(userId);
        u.setDisplayName(req.displayName().strip());   // dirty checking saves it at commit
        return UserDto.from(u);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest req) {
        User u = load(userId);
        requirePassword(u, req.currentPassword(), "Your current password is incorrect.");
        if (encoder.matches(req.newPassword(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SAME_PASSWORD", "Choose a password you have not used for this account.");
        }
        u.setPasswordHash(encoder.encode(req.newPassword()));
    }

    /** Sessions have no ON DELETE CASCADE to users, so they go first; turns, feedback and notifications cascade from them. */
    @Transactional
    public void deleteAccount(UUID userId, DeleteAccountRequest req) {
        User u = load(userId);
        requirePassword(u, req.password(), "That password is incorrect.");
        sessions.deleteAllOwnedBy(userId);
        users.delete(u);
    }

    private User load(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue."));
    }

    // 400, not 401: the frontend treats 401 as "signed out" and would log the user out for a typo.
    private void requirePassword(User u, String password, String message) {
        if (!encoder.matches(password, u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WRONG_PASSWORD", message);
        }
    }
}
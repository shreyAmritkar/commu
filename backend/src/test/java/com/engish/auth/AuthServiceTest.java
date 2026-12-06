package com.engish.auth;

import com.engish.auth.dto.RegisterRequest;
import com.engish.auth.entity.User;
import com.engish.auth.model.Role;
import com.engish.auth.repository.UserRepository;
import com.engish.auth.security.JwtService;
import com.engish.auth.service.AuthService;
import com.engish.common.exception.ApiException;
import com.engish.session.repository.SessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.engish.auth.dto.*;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock UserRepository users;
    @Mock SessionRepository sessions;
    @Mock JwtService jwt;
    PasswordEncoder encoder = new BCryptPasswordEncoder(4);   // low cost = fast tests
    AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(users,  sessions, encoder, jwt);
    }

    private User userWithPassword(String raw, boolean enabled) {
        User u = new User();
        u.setEmail("a@b.com");
        u.setPasswordHash(encoder.encode(raw));
        u.setDisplayName("A");
        u.setRole(Role.USER);
        u.setEnabled(enabled);   // adjust if your setter is named differently
        return u;
    }

    @Test
    void register_rejectsDuplicateEmail() {
        when(users.existsByEmailIgnoreCase("a@b.com")).thenReturn(true);
        assertThatThrownBy(() -> service.register(new RegisterRequest("A@B.com ", "password1", "A")))
                .isInstanceOfSatisfying(ApiException.class, e -> {
                    assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(e.getCode()).isEqualTo("EMAIL_TAKEN");
                });
        verify(users, never()).save(any());
    }

    @Test
    void register_alwaysCreatesNormalUser() {
        when(users.existsByEmailIgnoreCase(any())).thenReturn(false);
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        service.register(new RegisterRequest("a@b.com", "password1", "A"));
        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(users).save(captor.capture());
        assertThat(captor.getValue().getRole()).isEqualTo(Role.USER);
        assertThat(captor.getValue().getPasswordHash()).isNotEqualTo("password1");   // stored hashed
    }

    @Test
    void login_unknownEmailAndWrongPassword_giveSameError() {
        when(users.findByEmailIgnoreCase("nobody@x.com")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("a@b.com")).thenReturn(Optional.of(userWithPassword("rightpass1", true)));

        ApiException unknown = catchApi(() -> service.login(new LoginRequest("nobody@x.com", "whatever1")));
        ApiException wrong = catchApi(() -> service.login(new LoginRequest("a@b.com", "wrongpass1")));

        assertThat(unknown.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(wrong.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(unknown.getMessage()).isEqualTo(wrong.getMessage());   // no user enumeration
    }

    @Test
    void login_disabledUserIsRejectedEvenWithCorrectPassword() {
        when(users.findByEmailIgnoreCase("a@b.com")).thenReturn(Optional.of(userWithPassword("rightpass1", false)));
        assertThat(catchApi(() -> service.login(new LoginRequest("a@b.com", "rightpass1"))).getStatus())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void changePassword_wrongCurrent_is400Not401() {
        UUID id = UUID.randomUUID();
        when(users.findById(id)).thenReturn(Optional.of(userWithPassword("rightpass1", true)));
        ApiException e = catchApi(() -> service.changePassword(id, new ChangePasswordRequest("nope-nope1", "brandnew123")));
        assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);   // 401 would log the user out in the frontend
        assertThat(e.getCode()).isEqualTo("WRONG_PASSWORD");
    }

    @Test
    void changePassword_sameAsCurrent_isRejected() {
        UUID id = UUID.randomUUID();
        when(users.findById(id)).thenReturn(Optional.of(userWithPassword("rightpass1", true)));
        assertThat(catchApi(() -> service.changePassword(id, new ChangePasswordRequest("rightpass1", "rightpass1"))).getCode())
                .isEqualTo("SAME_PASSWORD");
    }

    @Test
    void deleteAccount_removesSessionsBeforeUser() {
        UUID id = UUID.randomUUID();
        User u = userWithPassword("rightpass1", true);
        when(users.findById(id)).thenReturn(Optional.of(u));
        service.deleteAccount(id, new DeleteAccountRequest("rightpass1"));
        InOrder order = inOrder(sessions, users);
        order.verify(sessions).deleteAllOwnedBy(id);   // FK has no cascade, so this order matters
        order.verify(users).delete(u);
    }

    @Test
    void deleteAccount_wrongPassword_deletesNothing() {
        UUID id = UUID.randomUUID();
        when(users.findById(id)).thenReturn(Optional.of(userWithPassword("rightpass1", true)));
        catchApi(() -> service.deleteAccount(id, new DeleteAccountRequest("bad-bad-bad")));
        verify(sessions, never()).deleteAllOwnedBy(any());
        verify(users, never()).delete(any());
    }

    private ApiException catchApi(Runnable r) {
        try { r.run(); } catch (ApiException e) { return e; }
        throw new AssertionError("expected ApiException");
    }
}
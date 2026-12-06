package com.engish.auth;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;

import com.engish.auth.security.JwtService;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;
import com.engish.auth.config.SecurityProperties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {
    static final String SECRET = "0123456789-0123456789-0123456789-ab";   // 35 chars
    JwtService jwt = new JwtService(new SecurityProperties(SECRET, 60));

    private String tokenFor(UUID id, String secret, long expiresInMs) {
        return Jwts.builder().subject(id.toString())
                .expiration(new Date(System.currentTimeMillis() + expiresInMs))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }

    @Test
    void validToken_returnsUserId() {
        UUID id = UUID.randomUUID();
        assertThat(jwt.parseUserId(tokenFor(id, SECRET, 60_000))).contains(id);
    }

    @Test
    void expiredToken_isRejected() {
        assertThat(jwt.parseUserId(tokenFor(UUID.randomUUID(), SECRET, -1_000))).isEmpty();
    }

    @Test
    void tokenSignedWithOtherKey_isRejected() {
        assertThat(jwt.parseUserId(tokenFor(UUID.randomUUID(), "another-secret-another-secret-another-1", 60_000))).isEmpty();
    }

    @Test
    void garbageAndTamperedTokens_areRejected() {
        String good = tokenFor(UUID.randomUUID(), SECRET, 60_000);
        assertThat(jwt.parseUserId("not-a-jwt")).isEmpty();
        assertThat(jwt.parseUserId(good.substring(0, good.length() - 3) + "abc")).isEmpty();
    }

    @Test
    void shortSecret_failsFast() {
        assertThatThrownBy(() -> new JwtService(new SecurityProperties("short", 60)))
                .isInstanceOf(IllegalStateException.class);
    }
}
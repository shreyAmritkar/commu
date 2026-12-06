package com.engish.auth.security;

import java.util.UUID;

import com.engish.auth.model.Role;

public record AuthUser(UUID id, Role role) {
}
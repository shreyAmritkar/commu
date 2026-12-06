package com.engish.auth.dto;

import java.util.UUID;

import com.engish.auth.entity.User;
import com.engish.auth.model.Role;

public record UserDto(UUID id, String email, String displayName, Role role) {
    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getDisplayName(), u.getRole());
    }
}
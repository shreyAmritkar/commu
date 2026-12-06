package com.engish.auth.dto;

public record AuthResponse(String token, UserDto user) {
}
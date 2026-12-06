package com.engish.scenario.dto;

import jakarta.validation.constraints.*;

import java.util.List;

/** Body for creating or replacing a scenario (admin only). */
public record ScenarioRequest(
        @NotBlank(message = "Title is required") @Size(max = 200) String title,
        @NotBlank(message = "Description is required") @Size(max = 2000) String description,
        @NotBlank @Pattern(regexp = "WORKPLACE|CONFLICT|DIFFICULT|SOCIAL|NEGOTIATION", message = "Unknown category") String category,
        @NotBlank(message = "Your role is required") @Size(max = 200) String userRole,
        @NotBlank(message = "Their role is required") @Size(max = 200) String aiRole,
        @NotBlank(message = "Emotional context is required") @Size(max = 2000) String emotionalContext,
        @NotBlank(message = "Objective is required") @Size(max = 2000) String objective,
        @NotEmpty(message = "Add at least one success criterion") @Size(max = 8, message = "At most 8 success criteria")
        List<@NotBlank @Size(max = 300) String> successCriteria,
        @NotBlank @Pattern(regexp = "EASY|MEDIUM|HARD", message = "Difficulty must be EASY, MEDIUM or HARD") String difficulty,
        @Min(value = 2, message = "At least 2 turns") @Max(value = 15, message = "At most 15 turns") int maxTurns,
        @NotNull(message = "Pick a character") Long characterId) {
}
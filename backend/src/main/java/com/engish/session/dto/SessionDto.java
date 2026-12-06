package com.engish.session.dto;

import com.engish.character.dto.CharacterDto;
import com.engish.interaction.dto.TurnDto;
import com.engish.scenario.dto.ScenarioDto;
import com.engish.session.entity.SessionStatus;
import com.engish.style.dto.StyleDto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SessionDto(UUID id, SessionStatus status, ScenarioDto scenario, CharacterDto character, StyleDto style,
                         int userTurnCount, int maxTurns, String mood, String sceneState, String goalProgress,
                         Instant createdAt, Instant completedAt, List<TurnDto> turns) {
}

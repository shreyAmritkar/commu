package com.engish.session.dto;

import java.time.Instant;
import java.util.UUID;

import com.engish.common.dto.JobStatus;
import com.engish.session.entity.SessionStatus;

public record SessionSummaryDto(UUID id, String scenarioTitle, String category, String characterName, String styleName,
                                SessionStatus status, int userTurnCount, int maxTurns, Integer overallScore,
                                JobStatus feedbackStatus, Instant createdAt) {
}
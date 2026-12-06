package com.engish.evaluation.dto;

import java.time.Instant;

import com.engish.common.dto.JobStatus;
import com.engish.evaluation.entity.EvaluationResult;

public record EvaluationDto(Long id, JobStatus status, Integer overallScore, String outcome, String summary,
                            EvaluationResult details, String errorMessage, Instant createdAt) {
}
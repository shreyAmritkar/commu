package com.engish.feedback.dto;

import java.time.Instant;

import com.engish.common.dto.JobStatus;
import com.engish.feedback.entity.Comparison;

public record AlternativeReplyDto(Long id, Long turnId, Long styleId, String styleName, String inspiredBy, JobStatus status,
                                  String originalMessage, String alternativeMessage, Comparison comparison,
                                  String errorMessage, Instant createdAt) {
}
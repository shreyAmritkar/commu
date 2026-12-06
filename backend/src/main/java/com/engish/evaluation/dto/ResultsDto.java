package com.engish.evaluation.dto;

import com.engish.feedback.dto.AlternativeReplyDto;
import com.engish.session.dto.SessionDto;

import java.util.List;

public record ResultsDto(SessionDto session, EvaluationDto evaluation, List<AlternativeReplyDto> alternativeReplies) {
}

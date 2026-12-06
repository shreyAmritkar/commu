package com.engish.common.service;

import com.engish.common.exception.ApiException;
import com.engish.feedback.repository.AlternativeReplyRepository;
import com.engish.interaction.entity.Speaker;
import com.engish.interaction.repository.TurnRepository;
import com.engish.session.repository.SessionRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

/** Rolling 24-hour caps on the expensive actions, counted from the database. Limits are configurable so load tests can raise them. */
@Service
public class QuotaService {
    private final SessionRepository sessions;
    private final TurnRepository turns;
    private final AlternativeReplyRepository alternatives;
    private final int sessionsPerDay;
    private final int turnsPerDay;
    private final int alternativesPerDay;

    public QuotaService(SessionRepository sessions, TurnRepository turns, AlternativeReplyRepository alternatives,
                        @Value("${QUOTA_SESSIONS_PER_DAY:20}") int sessionsPerDay,
                        @Value("${QUOTA_TURNS_PER_DAY:300}") int turnsPerDay,
                        @Value("${QUOTA_ALTERNATIVES_PER_DAY:40}") int alternativesPerDay) {
        this.sessions = sessions;
        this.turns = turns;
        this.alternatives = alternatives;
        this.sessionsPerDay = sessionsPerDay;
        this.turnsPerDay = turnsPerDay;
        this.alternativesPerDay = alternativesPerDay;
    }

    public void checkSession(UUID userId) {
        if (sessions.countByUserIdAndCreatedAtAfter(userId, since()) >= sessionsPerDay) throw exceeded("new conversations");
    }

    public void checkTurn(UUID userId) {
        if (turns.countUserTurnsSince(userId, Speaker.USER, since()) >= turnsPerDay) throw exceeded("messages");
    }

    public void checkAlternative(UUID userId) {
        if (alternatives.countSince(userId, since()) >= alternativesPerDay) throw exceeded("alternative replies");
    }

    private static Instant since() {
        return Instant.now().minus(24, ChronoUnit.HOURS);
    }

    private static ApiException exceeded(String what) {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "QUOTA_EXCEEDED",
                "You have reached the daily limit for " + what + ". Please try again tomorrow.");
    }
}